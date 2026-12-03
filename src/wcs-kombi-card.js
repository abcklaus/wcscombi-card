/*
 * WCS Kombi Card – Lovelace-Karte für Home Assistant
 * Zeigt die Energieflüsse eines Wechselrichter/Ladegeräts (WCS Kombi)
 * zwischen Landstrom, Kombi, AC-Verbrauchern und Batterie.
 * Datenquelle: https://github.com/abcklaus/ha-esphome-wcscombi
 */

const CARD_VERSION = "__VERSION__";

const DEFAULTS = {
  name: "WCS Kombi",
  show_diagram: true,
  temp_warning: 60,
  temp_critical: 75,
  soc_low: 20,
  max_power: 2000,
  max_current: 100,
  confirm_off: true,
  details_expanded: false,
  flow_values: "both",
};

// Fallback-Nachkommastellen, falls die Entität keine display_precision hat
const PRECISION = {
  ac_in_power: 0,
  ac_in_voltage: 0,
  ac_in_current: 1,
  ac_out_power: 0,
  ac_out_voltage: 0,
  ac_out_current: 1,
  ac_frequency: 1,
  max_shore_current: 1,
  battery_soc: 0,
  battery_voltage: 2,
  battery_current: 1,
  battery_power: 0,
  load_percent: 0,
  temperature_1: 1,
  temperature_2: 1,
  max_charge_percent: 0,
  max_charge_current: 0,
};

const LABELS = {
  de: {
    shore: "Landstrom",
    load: "AC-Verbraucher",
    battery: "Batterie",
    kombi: "Kombi",
    in_power: "Leistung",
    in_voltage: "Spannung",
    in_current: "Strom",
    in_frequency: "Frequenz",
    max_shore: "Max. Landstrom",
    out_power: "Leistung",
    out_voltage: "Spannung",
    out_current: "Strom",
    out_frequency: "Frequenz",
    soc: "Ladezustand",
    bat_current: "Strom",
    bat_power: "Leistung",
    bat_voltage: "Spannung",
    max_charge: "Max. Ladestrom",
    state: "Betriebszustand",
    load_pct: "Auslastung",
    temp1: "Temperatur 1",
    temp2: "Temperatur 2",
    charging: "lädt",
    discharging: "entlädt",
    assisting: "stützt Netz",
    idle: "kein Strom",
    calculated: "berechnet",
    unavailable: "nicht verfügbar",
    not_connected: "nicht verbunden",
    limit: "Limit",
    of_limit: "vom Limit",
    assist_badge: "Batterie unterstützt",
    assist_text: "Batterie unterstützt den Landstrom",
    grid: "Netz",
    warning: "erhöht",
    critical: "zu heiß",
    low: "niedrig",
    mode_off: "Aus",
    mode_idle: "Bereit",
    mode_inverter: "Wechselrichter",
    mode_charger: "Ladegerät",
    mode_assist: "Netz + Batterie",
    details: "Details",
    on: "Ein",
    off: "Aus",
    confirm_off_q: "Kombi ausschalten?",
    cancel: "Abbrechen",
    turn_off: "Ausschalten",
    switch_label: "Kombi ein/aus",
  },
  en: {
    shore: "Shore power",
    load: "AC loads",
    battery: "Battery",
    kombi: "Combi",
    in_power: "Power",
    in_voltage: "Voltage",
    in_current: "Current",
    in_frequency: "Frequency",
    max_shore: "Max. shore current",
    out_power: "Power",
    out_voltage: "Voltage",
    out_current: "Current",
    out_frequency: "Frequency",
    soc: "State of charge",
    bat_current: "Current",
    bat_power: "Power",
    bat_voltage: "Voltage",
    max_charge: "Max. charge current",
    state: "Operating state",
    load_pct: "Load",
    temp1: "Temperature 1",
    temp2: "Temperature 2",
    charging: "charging",
    discharging: "discharging",
    assisting: "assisting grid",
    idle: "no current",
    calculated: "calculated",
    unavailable: "unavailable",
    not_connected: "not connected",
    limit: "Limit",
    of_limit: "of limit",
    assist_badge: "Battery assist",
    assist_text: "Battery is assisting shore power",
    grid: "Grid",
    warning: "elevated",
    critical: "too hot",
    low: "low",
    mode_off: "Off",
    mode_idle: "Ready",
    mode_inverter: "Inverter",
    mode_charger: "Charger",
    mode_assist: "Grid + battery",
    details: "Details",
    on: "On",
    off: "Off",
    confirm_off_q: "Turn off the combi?",
    cancel: "Cancel",
    turn_off: "Turn off",
    switch_label: "Combi on/off",
  },
};

// Kreuz-Layout: Landstrom links, Verbraucher rechts, Batterie unten, Kombi mittig
const VENTS = [102, 108, 114, 120, 126, 132, 138]
  .map((y) => `M140 ${y} H196 M204 ${y} H260`)
  .join(" ");

const CHEVRON = '<svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.41 8.58 12 13.17l4.59-4.59L18 10l-6 6-6-6z"/></svg>';

const DIAGRAM = `
  <svg class="diagram" viewBox="0 0 400 266" role="img" aria-hidden="true">
    <!-- Kabel (liegen hinter dem Gerät) -->
    <g class="wire shore">
      <path class="base" d="M64 97 H130"/>
      <path class="dash" d="M64 97 H130"/>
    </g>
    <g class="wire load">
      <path class="base" d="M270 97 H336"/>
      <path class="dash" d="M270 97 H336"/>
    </g>
    <g class="wire battery">
      <path class="base" d="M200 156 V190"/>
      <path class="dash" d="M200 156 V190"/>
    </g>
    <text class="flow-label shore-label l1" x="97" y="88"></text>
    <text class="flow-label shore-label l2" x="97" y="110"></text>
    <text class="flow-label limit-label" x="97" y="124">{limit}</text>
    <text class="flow-label load-label l1" x="303" y="88"></text>
    <text class="flow-label load-label l2" x="303" y="110"></text>
    <text class="flow-label battery-label l1 left" x="192" y="177"></text>
    <text class="flow-label battery-label l2 right" x="208" y="177"></text>

    <!-- Landstrom -->
    <g class="shore-box" data-click="shore">
      <text x="8" y="60" class="caption start">{shore}</text>
      <rect class="case" x="8" y="70" width="56" height="54" rx="6"/>
      <path class="plug" d="M28 80 V90 M44 80 V90 M23 90 H49 V100 a13 13 0 0 1 -26 0 Z M36 113 V120"/>
      <text x="36" y="140" class="sub-caption shore-sub"></text>
    </g>

    <!-- AC-Verbraucher -->
    <g class="load-box" data-click="load">
      <text x="392" y="60" class="caption end">{load}</text>
      <rect class="case" x="336" y="70" width="56" height="54" rx="6"/>
      <circle class="socket" cx="364" cy="97" r="17"/>
      <circle class="pin" cx="357" cy="97" r="2.8"/>
      <circle class="pin" cx="371" cy="97" r="2.8"/>
      <path class="earth" d="M362 81.5 H366 M362 112.5 H366"/>
    </g>

    <!-- WCS Kombi -->
    <g class="device" data-click="device">
      <rect class="badge" x="140" y="2" width="120" height="18" rx="9"/>
      <text x="200" y="15" class="caption device-caption"></text>
      <rect class="flange" x="120" y="58" width="160" height="72" rx="5"/>
      <circle class="hole" cx="126" cy="94" r="3"/>
      <circle class="hole" cx="274" cy="94" r="3"/>
      <rect class="gland" x="144" y="146" width="11" height="10" rx="2"/>
      <rect class="gland" x="160" y="146" width="11" height="10" rx="2"/>
      <rect class="gland" x="176" y="146" width="11" height="10" rx="2"/>
      <rect class="gland" x="216" y="146" width="11" height="10" rx="2"/>
      <rect class="gland" x="232" y="146" width="11" height="10" rx="2"/>
      <rect class="body" x="130" y="24" width="140" height="124" rx="8"/>
      <path class="top" d="M130 38 V32 a8 8 0 0 1 8 -8 H262 a8 8 0 0 1 8 8 V38 Z"/>
      <text x="140" y="55" class="brand">WCS</text>
      <text x="140" y="66" class="sub-brand">Kombi</text>
      <rect class="led led-grid" x="222" y="45" width="9" height="12" rx="2"/>
      <rect class="led led-inv" x="236" y="45" width="9" height="12" rx="2"/>
      <rect class="led led-chg" x="250" y="45" width="9" height="12" rx="2"/>
      <rect class="strip" x="136" y="72" width="128" height="16" rx="2"/>
      <path class="sine" d="M142 80 q4 -7 8 0 t8 0"/>
      <rect class="load-track" x="164" y="77" width="94" height="6" rx="3"/>
      <rect class="load-fill" x="164" y="77" width="0" height="6" rx="3"/>
      <path class="front" d="M130 94 H270 V140 a8 8 0 0 1 -8 8 H138 a8 8 0 0 1 -8 -8 Z"/>
      <path class="vents" d="${VENTS}"/>
    </g>

    <!-- Batterie -->
    <g class="batt" data-click="battery">
      <rect class="cap" x="180" y="190" width="10" height="7" rx="1"/>
      <rect class="cap" x="210" y="190" width="10" height="7" rx="1"/>
      <rect class="case" x="168" y="197" width="64" height="62" rx="6"/>
      <rect class="fill" x="171" y="256" width="58" height="0" rx="3"/>
      <path class="bolt" d="M203 202 L193 219 H200 L197 232 L208 214 H201 Z"/>
      <text class="soc-text" x="200" y="249"></text>
      <text x="244" y="232" class="caption battery-caption">{battery}</text>
    </g>
  </svg>`;

// Zuordnung Anzeigefeld → Konfigurationsschlüssel
const FIELDS = {
  in_power: "ac_in_power",
  in_voltage: "ac_in_voltage",
  in_current: "ac_in_current",
  in_frequency: "ac_frequency",
  max_shore: "max_shore_current",
  out_power: "ac_out_power",
  out_voltage: "ac_out_voltage",
  out_current: "ac_out_current",
  out_frequency: "ac_frequency",
  soc: "battery_soc",
  bat_current: "battery_current",
  bat_power: "battery_power",
  bat_voltage: "battery_voltage",
  max_charge: "max_charge_percent",
  state: "state",
  load_pct: "load_percent",
  temp1: "temperature_1",
  temp2: "temperature_2",
};

class WcsKombiCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = undefined;
    this._hass = undefined;
  }

  static getConfigElement() {
    return document.createElement("wcs-kombi-card-editor");
  }

  static getStubConfig(hass) {
    const ids = Object.keys(hass?.states || {});
    // Entitäten der ESPHome-Firmware (ha-esphome-wcscombi) automatisch finden
    const find = (domain, ...slugs) => {
      for (const slug of slugs) {
        const hits = ids.filter(
          (id) => id.startsWith(`${domain}.`) && (id.endsWith(`_${slug}`) || id === `${domain}.${slug}`)
        );
        if (hits.length) return hits.find((id) => id.includes("kombi")) || hits[0];
      }
      return "";
    };
    const soc =
      ids.find((id) => id.startsWith("sensor.") && /(_soc$|^sensor\.soc$|state_of_charge|ladezustand)/.test(id)) || "";
    const config = {
      name: DEFAULTS.name,
      state: find("sensor", "betriebszustand", "operating_state"),
      shore_power: find("binary_sensor", "landstrom_vorhanden", "shore_power"),
      battery_assist: find("binary_sensor", "batterie_stutzt_netz", "batterie_stuetzt_netz", "battery_assist"),
      battery_soc: soc,
      battery_voltage: find("sensor", "batteriespannung"),
      battery_current: find("sensor", "batteriestrom"),
      battery_power: find("sensor", "batterieleistung"),
      ac_in_voltage: find("sensor", "ac_eingangsspannung"),
      ac_in_current: find("sensor", "ac_eingangsstrom"),
      ac_in_power: find("sensor", "ac_eingangsleistung"),
      max_shore_current: find("sensor", "max_landstrom"),
      ac_out_voltage: find("sensor", "ac_ausgangsspannung"),
      ac_out_power: find("sensor", "ac_ausgangsleistung"),
      ac_frequency: find("sensor", "ac_frequenz"),
      load_percent: find("sensor", "auslastung"),
      temperature_1: find("sensor", "temperatur_1"),
      temperature_2: find("sensor", "temperatur_2"),
      max_charge_percent: find("sensor", "max_ladestrom"),
      max_charge_current: find("sensor", "max_ladestrom_a"),
    };
    Object.keys(config).forEach((k) => config[k] === "" && delete config[k]);
    return config;
  }

  setConfig(config) {
    if (!config) throw new Error("Ungültige Konfiguration");
    this._config = { ...DEFAULTS, ...config };
    this._build();
    if (this._hass) this._update();
  }

  set hass(hass) {
    const langChanged = this._lang && this._lang !== this._langOf(hass);
    this._hass = hass;
    if (!this._config) return;
    if (langChanged || !this._lang) this._build();
    this._update();
  }

  getCardSize() {
    const diagram = this._config?.show_diagram === false ? 0 : 4;
    return diagram + (this._expanded ? 5 : 1) + 1;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  // ---------------------------------------------------------------- helpers

  _langOf(hass) {
    return (hass?.locale?.language || hass?.language || "de").slice(0, 2);
  }

  _t(key) {
    return (LABELS[this._langOf(this._hass)] || LABELS.en)[key] ?? LABELS.en[key] ?? key;
  }

  _read(key) {
    const entityId = this._config[key];
    if (!entityId) return null;
    const stateObj = this._hass?.states?.[entityId];
    if (!stateObj) return { entityId, missing: true, value: null };
    const value = parseFloat(stateObj.state);
    const precision =
      this._hass?.entities?.[entityId]?.display_precision ?? PRECISION[key] ?? 1;
    return {
      entityId,
      stateObj,
      value: Number.isFinite(value) ? value : null,
      unit: stateObj.attributes.unit_of_measurement || "",
      precision,
    };
  }

  // Binärsensor: true/false, null = nicht konfiguriert oder nicht verfügbar
  _bin(key) {
    const s = this._config[key] && this._hass?.states?.[this._config[key]];
    if (!s || s.state === "unavailable" || s.state === "unknown") return null;
    return s.state === "on";
  }

  // Betriebszustand als Text, null = nicht konfiguriert / nicht verfügbar
  _stateText() {
    const s = this._config.state && this._hass?.states?.[this._config.state];
    if (!s || s.state === "unavailable" || s.state === "unknown" || s.state === "") return null;
    return s.state;
  }

  _format(value, precision) {
    if (value === null || value === undefined) return "—";
    const locale = this._hass?.locale?.language || this._hass?.language || "de";
    return value.toLocaleString(locale, {
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    });
  }

  _moreInfo(entityId) {
    if (!entityId) return;
    const ev = new Event("hass-more-info", { bubbles: true, composed: true });
    ev.detail = { entityId };
    this.dispatchEvent(ev);
  }

  /**
   * Betriebsmodus: off | idle | inverter | charger | assist
   * 1. Betriebszustand-Text der ESPHome-Firmware
   * 2. Binärsensoren „Batterie stützt Netz“ / „Landstrom vorhanden“
   * 3. Messwerte
   */
  _mode(v) {
    const st = this._stateText();
    if (st) {
      const s = st.toLowerCase();
      if (s === "aus" || s === "off") return "off";
      if (s.includes("+")) return "assist"; // „Netz + Batterie“
      if (s.startsWith("wechselrichter") || s.startsWith("inverter")) return "inverter";
      if (s === "neustart" || s === "lader aus") return "idle";
      if (s.startsWith("lade") || s.startsWith("netz")) return "charger"; // Laden, Lader bereit/startet, Laden pausiert, Netz, Lader aus
      // „Unbekannt …“ → aus den Werten ableiten
    }
    const assist = this._bin("battery_assist");
    if (assist) return "assist";
    const anyValue = Object.values(v).some((x) => x !== null);
    let shore = this._bin("shore_power");
    if (shore === null) shore = v.inU !== null ? v.inU > 100 : (v.inP ?? 0) > 5;
    if (shore) {
      if (assist === null && v.batFlow !== null && v.batFlow < -0.5 && (v.outP ?? 0) > 5) return "assist";
      return "charger";
    }
    if ((v.outP ?? 0) > 1 || (v.outU ?? 0) > 100) return "inverter";
    return anyValue ? "idle" : "off";
  }

  // ---------------------------------------------------------------- render

  _build() {
    const c = this._config;
    this._lang = this._langOf(this._hass);
    const val = (key, primary = false) => `
      <div class="val ${primary ? "primary" : ""}" data-key="${key}" tabindex="0" role="button">
        <div class="label">${this._t(key)}</div>
        <div class="value"><span class="num">—</span><span class="unit"></span></div>
        <div class="sub"></div>
      </div>`;
    const diagram = DIAGRAM.replace(/\{(\w+)\}/g, (_, k) => escapeHtml(this._t(k)));

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <ha-card>
        ${c.name || c.switch ? `
          <div class="header">
            <div class="title">${escapeHtml(c.name || "")}</div>
            ${c.switch ? `
              <div class="power">
                <span class="power-state" tabindex="0" role="button"></span>
                <button class="toggle" role="switch" aria-checked="false" aria-label="${escapeHtml(this._t("switch_label"))}"><span class="knob"></span></button>
              </div>
              <div class="confirm" role="alertdialog">
                <span class="confirm-q">${this._t("confirm_off_q")}</span>
                <button class="btn cancel">${this._t("cancel")}</button>
                <button class="btn danger ok">${this._t("turn_off")}</button>
              </div>` : ""}
          </div>` : ""}
        ${c.show_diagram !== false ? diagram : ""}
        <div class="assist-banner">
          <ha-icon icon="mdi:battery-arrow-up"></ha-icon>
          <div><div class="assist-title">${this._t("assist_text")}</div><div class="assist-sum"></div></div>
        </div>
        <button class="details-toggle" aria-expanded="false">${CHEVRON}<span>${this._t("details")}</span></button>
        <div class="details"><div class="details-inner">
        <div class="groups">
          <section class="group shore">
            <div class="group-head"><ha-icon icon="mdi:power-plug"></ha-icon>${this._t("shore")}</div>
            ${val("in_power", true)}
            <div class="pair">${val("in_voltage")}${val("in_current")}</div>
            <div class="pair">${val("in_frequency")}${val("max_shore")}</div>
            <div class="bar"><div class="bar-fill"></div></div>
            <div class="bar-text"></div>
          </section>
          <section class="group load">
            <div class="group-head"><ha-icon icon="mdi:power-socket-de"></ha-icon>${this._t("load")}</div>
            ${val("out_power", true)}
            <div class="pair">${val("out_voltage")}${val("out_current")}</div>
            <div class="pair">${val("out_frequency")}</div>
          </section>
          <section class="group battery">
            <div class="group-head"><ha-icon class="bat-icon" icon="mdi:battery"></ha-icon>${this._t("battery")}</div>
            ${val("soc", true)}
            <div class="pair">${val("bat_current")}${val("bat_power")}</div>
            <div class="pair">${val("bat_voltage")}${val("max_charge")}</div>
          </section>
          <section class="group kombi">
            <div class="group-head"><ha-icon class="temp-icon" icon="mdi:sine-wave"></ha-icon>${this._t("kombi")}</div>
            ${val("state", true)}
            <div class="pair">${val("load_pct")}</div>
            <div class="pair">${val("temp1")}${val("temp2")}</div>
          </section>
        </div>
        </div></div>
      </ha-card>`;

    // Details auf-/zuklappen (Zustand pro Browser gemerkt)
    if (this._expanded === undefined) this._expanded = this._loadExpanded();
    this._applyExpanded();
    this.shadowRoot.querySelector(".details-toggle").addEventListener("click", () => {
      this._expanded = !this._expanded;
      this._applyExpanded();
      try {
        localStorage.setItem(this._storageKey(), this._expanded ? "1" : "0");
      } catch (e) { /* z. B. privater Modus */ }
    });

    // Schalter
    const toggle = this.shadowRoot.querySelector(".toggle");
    if (toggle) {
      toggle.addEventListener("click", () => this._onToggle());
      const stateEl = this.shadowRoot.querySelector(".power-state");
      stateEl.addEventListener("click", () => this._moreInfo(c.switch));
      stateEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") this._moreInfo(c.switch);
      });
      this.shadowRoot.querySelector(".confirm .cancel").addEventListener("click", () => this._showConfirm(false));
      this.shadowRoot.querySelector(".confirm .ok").addEventListener("click", () => {
        this._showConfirm(false);
        this._callSwitch(false);
      });
    }

    this.shadowRoot.querySelectorAll(".val, [data-click]").forEach((el) => {
      const open = () => this._moreInfo(el.dataset.entity);
      el.addEventListener("click", open);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") open();
      });
    });
  }

  // ---------------------------------------------------------------- details

  _storageKey() {
    return `wcs-kombi-card:${this._config.switch || this._config.state || this._config.name || "default"}:expanded`;
  }

  _loadExpanded() {
    try {
      const v = localStorage.getItem(this._storageKey());
      if (v === "1" || v === "0") return v === "1";
    } catch (e) { /* ignorieren */ }
    return this._config.details_expanded === true;
  }

  _applyExpanded() {
    const card = this.shadowRoot.querySelector("ha-card");
    if (!card) return;
    card.classList.toggle("expanded", !!this._expanded);
    this.shadowRoot.querySelector(".details-toggle").setAttribute("aria-expanded", String(!!this._expanded));
    const details = this.shadowRoot.querySelector(".details");
    if (this._expanded) details.removeAttribute("inert");
    else details.setAttribute("inert", "");
  }

  // ---------------------------------------------------------------- schalter

  _switchState() {
    const s = this._config.switch && this._hass?.states?.[this._config.switch];
    if (!s || s.state === "unavailable" || s.state === "unknown") return null;
    return s.state === "on";
  }

  _onToggle() {
    const on = this._switchState();
    if (on === null) return;
    if (on && this._config.confirm_off !== false) {
      this._showConfirm(true);
      return;
    }
    this._callSwitch(!on);
  }

  _showConfirm(show) {
    const header = this.shadowRoot.querySelector(".header");
    if (!header) return;
    header.classList.toggle("confirming", show);
    clearTimeout(this._confirmTimer);
    if (show) {
      this._confirmTimer = setTimeout(() => this._showConfirm(false), 8000);
      this.shadowRoot.querySelector(".confirm .cancel").focus();
    }
  }

  _callSwitch(on) {
    const id = this._config.switch;
    if (!id || !this._hass) return;
    const domain = id.split(".")[0];
    const toggle = this.shadowRoot.querySelector(".toggle");
    toggle?.classList.add("pending");
    clearTimeout(this._pendingTimer);
    this._pendingTimer = setTimeout(() => toggle?.classList.remove("pending"), 5000);
    this._hass.callService(domain, on ? "turn_on" : "turn_off", { entity_id: id });
  }

  _updateSwitch() {
    const toggle = this.shadowRoot.querySelector(".toggle");
    if (!toggle) return;
    const on = this._switchState();
    if (on !== this._lastSwitch) toggle.classList.remove("pending");
    this._lastSwitch = on;
    toggle.setAttribute("aria-checked", String(!!on));
    toggle.classList.toggle("on", !!on);
    toggle.disabled = on === null;
    this.shadowRoot.querySelector(".power-state").textContent =
      on === null ? this._t("unavailable") : on ? this._t("on") : this._t("off");
    if (!on) this._showConfirm(false);
  }

  /**
   * Ein Anzeigefeld setzen.
   * data: Ergebnis von _read (null = nicht konfiguriert)
   * opts.value / opts.text überschreiben den Messwert (berechnet bzw. Text)
   */
  _setVal(key, data, { sub = "", value, text, unit, precision, hide = false, entityId } = {}) {
    const el = this.shadowRoot.querySelector(`.val[data-key="${key}"]`);
    if (!el) return;
    const configured = !hide && (data !== null || value !== undefined || text !== undefined);
    el.classList.toggle("hidden", !configured);
    if (!configured) return;
    el.dataset.entity = entityId || data?.entityId || "";
    const override = value !== undefined || text !== undefined;
    const unavailable = !override && (data.missing || data.value === null);
    el.classList.toggle("unavailable", unavailable && value === undefined);
    let num;
    if (text !== undefined) num = text;
    else if (unavailable || value === null) num = "—";
    else num = this._format(value ?? data.value, precision ?? data.precision);
    el.querySelector(".num").textContent = num;
    el.querySelector(".unit").textContent =
      text !== undefined || unavailable || value === null ? "" : unit ?? data?.unit ?? "";
    el.querySelector(".sub").textContent = unavailable ? this._t("unavailable") : sub;
  }

  _update() {
    const root = this.shadowRoot;
    const card = root.querySelector("ha-card");
    if (!card) return;
    const c = this._config;
    this._updateSwitch();
    const r = (k) => this._read(k);
    const num = (d) => (d && !d.missing ? d.value : null);

    const inP = r("ac_in_power"), inU = r("ac_in_voltage"), inI = r("ac_in_current");
    const freq = r("ac_frequency"), maxShore = r("max_shore_current");
    const outP = r("ac_out_power"), outU = r("ac_out_voltage"), outI = r("ac_out_current");
    const soc = r("battery_soc"), batU = r("battery_voltage"), batI = r("battery_current"), batP = r("battery_power");
    const loadPct = r("load_percent"), t1 = r("temperature_1"), t2 = r("temperature_2");
    const maxChgPct = r("max_charge_percent"), maxChgA = r("max_charge_current");

    // ---- abgeleitete Größen
    const vInU = num(inU), vOutU = num(outU), vBatU = num(batU);
    const vInI = num(inI) ?? (num(inP) !== null && vInU > 50 ? num(inP) / vInU : null);
    const vInP = num(inP) ?? (num(inI) !== null && vInU !== null ? num(inI) * vInU : null);
    const vOutP = num(outP);
    const vOutI = num(outI) ?? (vOutP !== null && vOutU > 50 ? vOutP / vOutU : null);
    const vBatP = num(batP) ?? (num(batI) !== null && vBatU !== null ? num(batI) * vBatU : null);
    const batFlow = num(batI) ?? (vBatP !== null && vBatU ? vBatP / vBatU : null);
    const charging = batFlow !== null && batFlow > 0.2;
    const discharging = batFlow !== null && batFlow < -0.2;

    const mode = this._mode({ inU: vInU, inP: vInP, outP: vOutP, outU: vOutU, batFlow });
    const shore = mode === "charger" || mode === "assist";
    card.dataset.mode = mode;

    // Batterieanteil bei „Netz + Batterie“
    const assistW =
      vBatP !== null ? Math.abs(vBatP) : vOutP !== null && vInP !== null ? Math.max(vOutP - vInP, 0) : null;

    // Auslastung des Landstrom-Limits
    const vMaxShore = num(maxShore);
    const shoreRatio = shore && vInI !== null && vMaxShore > 0 ? vInI / vMaxShore : null;

    // ---- Landstrom
    const shoreGroup = root.querySelector(".group.shore");
    shoreGroup.classList.toggle("inactive", !shore);
    this._setVal("in_power", inP, {
      value: !inP && vInP !== null ? vInP : undefined,
      unit: "W",
      precision: 0,
      entityId: c.ac_in_power || c.ac_in_current,
      hide: !inP && !inI,
      sub: !shore && mode !== "off" ? this._t("not_connected") : !inP && vInP !== null ? this._t("calculated") : "",
    });
    this._setVal("in_voltage", inU);
    this._setVal("in_current", inI);
    this._setVal("in_frequency", freq, { hide: !shore });
    this._setVal("max_shore", maxShore);
    const bar = shoreGroup.querySelector(".bar");
    const barText = shoreGroup.querySelector(".bar-text");
    const showBar = shoreRatio !== null;
    bar.classList.toggle("hidden", !showBar);
    barText.classList.toggle("hidden", !showBar);
    if (showBar) {
      const pct = Math.min(Math.max(shoreRatio, 0), 1) * 100;
      bar.querySelector(".bar-fill").style.width = `${pct.toFixed(1)}%`;
      bar.classList.toggle("full", mode === "assist" || shoreRatio >= 0.95);
      barText.textContent = `${this._format(Math.round(shoreRatio * 100), 0)} % ${this._t("of_limit")}`;
    }

    // ---- AC-Verbraucher
    this._setVal("out_power", outP);
    this._setVal("out_voltage", outU);
    this._setVal("out_current", outI, {
      value: !outI && vOutI !== null ? vOutI : !outI && outP ? null : undefined,
      unit: "A",
      precision: 1,
      entityId: c.ac_out_current || c.ac_out_power,
      hide: !outI && !outP,
      sub: !outI && vOutI !== null ? this._t("calculated") : "",
    });
    this._setVal("out_frequency", freq);

    // ---- Batterie
    const vSoc = num(soc);
    const socLow = vSoc !== null && vSoc < Number(c.soc_low);
    this._setVal("soc", soc, { sub: socLow ? this._t("low") : "" });
    const batState =
      batFlow === null ? "" : mode === "assist" && discharging ? this._t("assisting")
        : charging ? this._t("charging") : discharging ? this._t("discharging") : this._t("idle");
    this._setVal("bat_current", batI, { sub: batState });
    this._setVal("bat_power", batP, { sub: !batI ? batState : "" });
    this._setVal("bat_voltage", batU);
    // max. Ladestrom nur im Ladegerät-Modus: „80 %“ mit „64 A“ darunter
    const chgA = num(maxChgA) !== null ? `${this._format(num(maxChgA), maxChgA.precision)} A` : "";
    this._setVal("max_charge", maxChgPct || maxChgA, {
      sub: maxChgPct ? chgA : "",
      entityId: c.max_charge_percent || c.max_charge_current,
      hide: mode !== "charger" || (!maxChgPct && !maxChgA),
    });
    root.querySelector(".group.battery").classList.toggle("low", socLow);
    root.querySelector(".group.battery").classList.toggle("assist", mode === "assist");

    // ---- Kombi
    const stateLabel = this._stateText() ?? this._t(`mode_${mode}`);
    this._setVal("state", null, { text: stateLabel, entityId: c.state });
    this._setVal("load_pct", loadPct);
    const temps = [num(t1), num(t2)].filter((x) => x !== null);
    const tMax = temps.length ? Math.max(...temps) : null;
    let tempLevel = "ok";
    if (tMax !== null) {
      if (tMax >= Number(c.temp_critical)) tempLevel = "critical";
      else if (tMax >= Number(c.temp_warning)) tempLevel = "warning";
    }
    const levelOf = (t) =>
      t === null ? "" : t >= Number(c.temp_critical) ? this._t("critical") : t >= Number(c.temp_warning) ? this._t("warning") : "";
    this._setVal("temp1", t1, { sub: levelOf(num(t1)) });
    this._setVal("temp2", t2, { sub: levelOf(num(t2)) });
    root.querySelector(".group.kombi").dataset.level = tempLevel;
    root.querySelector(".temp-icon").setAttribute("icon", tempLevel === "ok" ? "mdi:sine-wave" : "mdi:thermometer-alert");

    // Gruppen ohne konfigurierte Werte ausblenden
    root.querySelectorAll(".group").forEach((g) => {
      g.classList.toggle("hidden", !g.querySelector(".val:not(.hidden)"));
    });
    root.querySelectorAll(".pair").forEach((p) => {
      p.classList.toggle("hidden", !p.querySelector(".val:not(.hidden)"));
    });

    root.querySelector(".bat-icon").setAttribute("icon", batteryIcon(vSoc, charging, socLow));

    // Hinweis „Batterie unterstützt“
    const banner = root.querySelector(".assist-banner");
    banner.classList.toggle("show", mode === "assist");
    if (mode === "assist") {
      const w = (x) => (x === null ? "—" : `${this._format(x, 0)} W`);
      root.querySelector(".assist-sum").textContent =
        `${this._t("grid")} ${w(vInP)} + ${this._t("battery")} ${w(assistW)} = ${w(vOutP)}`;
    }

    // ---- Grafik
    const svg = root.querySelector(".diagram");
    if (!svg) return;
    svg.dataset.mode = mode;
    const speed = (ratio) => `${(3 - Math.min(Math.max(ratio, 0), 1) * 2.4).toFixed(2)}s`;
    const maxPower = Number(c.max_power) || 2000;
    const fmtW = (x) => `${this._format(Math.abs(x), 0)} W`;
    const fmtA = (x) => `${this._format(Math.abs(x), 1)} A`;
    // Kabelbeschriftung: Leistung und/oder Strom (flow_values)
    // waagerecht: erster Wert über, zweiter unter der Leitung
    // senkrecht:  Leistung links, Strom rechts der Leitung
    const setFlow = (name, active, watts, amps, vertical = false) => {
      const show = c.flow_values || "both";
      let w = active && show !== "current" && watts !== null ? fmtW(watts) : "";
      const a = active && show !== "power" && amps !== null ? fmtA(amps) : "";
      if (active && !w && !a && watts !== null) w = fmtW(watts); // nur Strom gewählt, aber keiner vorhanden
      const lines = vertical ? [w, a] : [w, a].filter(Boolean);
      svg.querySelector(`.${name}-label.l1`).textContent = lines[0] || "";
      svg.querySelector(`.${name}-label.l2`).textContent = lines[1] || "";
    };

    const shoreActive = shore && ((vInP ?? 0) > 1 || (vInI ?? 0) > 0.05);
    const shoreWire = svg.querySelector(".wire.shore");
    shoreWire.classList.toggle("active", shoreActive);
    shoreWire.style.setProperty("--speed", speed((vInP || 0) / maxPower));
    setFlow("shore", shoreActive, vInP, vInI);
    svg.querySelector(".limit-label").classList.toggle("show", mode === "assist" || (shoreRatio ?? 0) >= 0.95);
    svg.querySelector(".shore-box").classList.toggle("inactive", !shore);
    svg.querySelector(".shore-sub").textContent = !shore && mode !== "off" ? this._t("not_connected") : "";

    const loadActive = (vOutP ?? 0) > 1;
    const loadWire = svg.querySelector(".wire.load");
    loadWire.classList.toggle("active", loadActive);
    loadWire.style.setProperty("--speed", speed((vOutP || 0) / maxPower));
    setFlow("load", loadActive, vOutP, vOutI);

    const batWire = svg.querySelector(".wire.battery");
    batWire.classList.toggle("active", charging || discharging);
    batWire.classList.toggle("reverse", discharging);
    batWire.classList.toggle("assist", mode === "assist");
    batWire.style.setProperty("--speed", speed(Math.abs(batFlow || 0) / (Number(c.max_current) || 100)));
    setFlow("battery", charging || discharging, vBatP, batFlow, true);

    svg.querySelector(".led-grid").classList.toggle("on", shore);
    svg.querySelector(".led-inv").classList.toggle("on", mode === "inverter" || mode === "assist");
    svg.querySelector(".led-chg").classList.toggle("on", mode === "charger" && charging);
    svg.querySelector(".led-chg").classList.toggle("blink", mode === "charger" && !charging);

    // Auslastung (Sensor oder P_out / max_power)
    const loadRatio = num(loadPct) !== null ? num(loadPct) / 100 : vOutP !== null ? vOutP / maxPower : 0;
    const loadFill = svg.querySelector(".load-fill");
    loadFill.setAttribute("width", (Math.min(Math.max(loadRatio, 0), 1) * 94).toFixed(1));
    loadFill.classList.toggle("high", loadRatio >= 0.9);

    // Gerät: Beschriftung bzw. Badge
    const caption = svg.querySelector(".device-caption");
    const badge = svg.querySelector(".badge");
    caption.textContent = mode === "assist" ? `⚠ ${this._t("assist_badge")}` : stateLabel;
    badge.setAttribute("width", Math.max(caption.textContent.length * 6.6 + 20, 60).toFixed(0));
    badge.setAttribute("x", (200 - Number(badge.getAttribute("width")) / 2).toFixed(0));

    // Batterie: Füllstand nach SoC
    const fill = svg.querySelector(".batt .fill");
    const h = vSoc === null ? 0 : (Math.min(Math.max(vSoc, 0), 100) / 100) * 56;
    fill.setAttribute("height", h.toFixed(1));
    fill.setAttribute("y", (256 - h).toFixed(1));
    svg.querySelector(".soc-text").textContent = vSoc === null ? "" : `${this._format(vSoc, 0)} %`;
    const batt = svg.querySelector(".batt");
    batt.classList.toggle("charging", charging);
    batt.classList.toggle("low", socLow);

    // Klickziele der Grafik
    svg.querySelector(".shore-box").dataset.entity = c.ac_in_power || c.ac_in_voltage || c.shore_power || "";
    svg.querySelector(".load-box").dataset.entity = c.ac_out_power || c.ac_out_voltage || "";
    svg.querySelector(".device").dataset.entity = c.state || c.load_percent || "";
    batt.dataset.entity = c.battery_soc || c.battery_current || c.battery_power || "";
  }
}

function batteryIcon(soc, charging, low) {
  if (soc === null) return charging ? "mdi:battery-charging" : "mdi:battery";
  const step = Math.round(Math.min(Math.max(soc, 0), 100) / 10) * 10;
  if (charging) return step >= 100 ? "mdi:battery-charging-100" : step <= 0 ? "mdi:battery-charging-outline" : `mdi:battery-charging-${step}`;
  if (low) return "mdi:battery-alert";
  if (step >= 100) return "mdi:battery";
  if (step <= 0) return "mdi:battery-outline";
  return `mdi:battery-${step}`;
}

// -------------------------------------------------------------------- editor

const ent = (domain) => ({ entity: { domain } });
const numSel = (min, max, unit, step = 1) => ({ number: { min, max, step, unit_of_measurement: unit, mode: "box" } });
const section = (name, title, icon, schema, expanded = false) => ({
  type: "expandable", name, title, icon, flatten: true, expanded, schema,
});

const EDITOR_SCHEMA = [
  { name: "name", selector: { text: {} } },
  section("sec_state", "Betriebszustand", "mdi:state-machine", [
    { name: "state", selector: ent("sensor") },
    { name: "shore_power", selector: ent("binary_sensor") },
    { name: "battery_assist", selector: ent("binary_sensor") },
    { name: "switch", selector: { entity: { domain: ["switch", "input_boolean", "light"] } } },
    { name: "confirm_off", selector: { boolean: {} } },
  ], true),
  section("sec_battery", "Batterie", "mdi:battery", [
    { name: "battery_soc", selector: ent("sensor") },
    { name: "battery_voltage", selector: ent("sensor") },
    { name: "battery_current", selector: ent("sensor") },
    { name: "battery_power", selector: ent("sensor") },
  ]),
  section("sec_shore", "Landstrom (AC-Eingang)", "mdi:power-plug", [
    { name: "ac_in_power", selector: ent("sensor") },
    { name: "ac_in_voltage", selector: ent("sensor") },
    { name: "ac_in_current", selector: ent("sensor") },
    { name: "max_shore_current", selector: ent("sensor") },
  ]),
  section("sec_load", "AC-Verbraucher (AC-Ausgang)", "mdi:power-socket-de", [
    { name: "ac_out_power", selector: ent("sensor") },
    { name: "ac_out_voltage", selector: ent("sensor") },
    { name: "ac_out_current", selector: ent("sensor") },
    { name: "ac_frequency", selector: ent("sensor") },
  ]),
  section("sec_kombi", "Kombi", "mdi:sine-wave", [
    { name: "load_percent", selector: ent("sensor") },
    { name: "temperature_1", selector: ent("sensor") },
    { name: "temperature_2", selector: ent("sensor") },
    { name: "max_charge_percent", selector: ent("sensor") },
    { name: "max_charge_current", selector: ent("sensor") },
  ]),
  section("sec_limits", "Schwellwerte & Darstellung", "mdi:tune", [
    {
      type: "grid",
      name: "",
      schema: [
        { name: "temp_warning", selector: numSel(0, 120, "°C") },
        { name: "temp_critical", selector: numSel(0, 120, "°C") },
        { name: "soc_low", selector: numSel(0, 100, "%") },
        { name: "max_power", selector: numSel(100, 10000, "W", 100) },
        { name: "max_current", selector: numSel(1, 500, "A") },
      ],
    },
    { name: "show_diagram", selector: { boolean: {} } },
    { name: "details_expanded", selector: { boolean: {} } },
    {
      name: "flow_values",
      selector: {
        select: {
          mode: "dropdown",
          options: [
            { value: "both", label: "Leistung und Strom" },
            { value: "power", label: "nur Leistung (W)" },
            { value: "current", label: "nur Strom (A)" },
          ],
        },
      },
    },
  ]),
];

const EDITOR_LABELS = {
  name: "Titel",
  state: "Betriebszustand (Text)",
  shore_power: "Landstrom vorhanden (optional)",
  battery_assist: "Batterie stützt Netz (optional)",
  battery_soc: "Ladezustand SoC % (z. B. vom Batterie-Shunt)",
  battery_voltage: "Batteriespannung",
  battery_current: "Batteriestrom (+ Laden / − Entladen)",
  battery_power: "Batterieleistung",
  ac_in_power: "AC-Eingangsleistung",
  ac_in_voltage: "AC-Eingangsspannung",
  ac_in_current: "AC-Eingangsstrom",
  max_shore_current: "Max. Landstrom",
  ac_out_power: "AC-Ausgangsleistung",
  ac_out_voltage: "AC-Ausgangsspannung",
  ac_out_current: "AC-Ausgangsstrom (optional, sonst P ÷ U)",
  ac_frequency: "AC-Frequenz",
  load_percent: "Auslastung %",
  temperature_1: "Temperatur 1",
  temperature_2: "Temperatur 2",
  max_charge_percent: "Max. Ladestrom %",
  max_charge_current: "Max. Ladestrom A",
  temp_warning: "Temperatur: Warnung ab",
  temp_critical: "Temperatur: kritisch ab",
  soc_low: "SoC niedrig unter",
  max_power: "Max. Leistung (Animation)",
  max_current: "Max. Batteriestrom (Animation)",
  show_diagram: "Grafik anzeigen",
  switch: "Schalter Kombi (Relais/Steckdose, optional)",
  confirm_off: "Ausschalten bestätigen",
  details_expanded: "Details anfangs aufgeklappt",
  flow_values: "Werte an den Kabeln",
};

class WcsKombiCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...DEFAULTS, ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
  }

  _render() {
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => EDITOR_LABELS[s.name] ?? s.title ?? s.name;
      this._form.addEventListener("value-changed", (ev) => {
        const config = { ...ev.detail.value };
        // leere Felder nicht in die YAML schreiben
        Object.keys(config).forEach((k) => {
          if (config[k] === "" || config[k] === undefined || config[k] === null) delete config[k];
        });
        this.dispatchEvent(
          new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true })
        );
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = EDITOR_SCHEMA;
    this._form.data = this._config;
  }
}

// -------------------------------------------------------------------- styles

const STYLES = `
  :host {
    /* per card-mod überschreibbar */
    --wcs-grid: #9b6bd6;
    --wcs-load: #ef7d22;
    --wcs-battery: #2f8fdd;
    --wcs-device: #6abf2e;
    --wcs-device-top: #1f2a44;
    --wcs-assist: var(--error-color, #e5533d);
    --wcs-warn: var(--warning-color, #ff8a00);
    --wcs-crit: var(--error-color, #db4437);
    --wcs-muted: var(--divider-color, rgba(127,127,127,0.3));
  }
  ha-card { display: block; overflow: hidden; padding-bottom: 16px; container-type: inline-size; }
  .header {
    display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px;
    padding: 16px 16px 0; color: var(--primary-text-color);
  }
  .title { flex: 1; min-width: 0; font-size: 1.25em; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .power { display: flex; align-items: center; gap: 8px; }
  .power-state { font-size: 0.85em; color: var(--secondary-text-color); cursor: pointer; }
  .toggle {
    position: relative; width: 40px; height: 22px; flex: none; padding: 0; cursor: pointer;
    border: none; border-radius: 11px; background: var(--wcs-muted); transition: background .2s;
  }
  .toggle .knob {
    position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%;
    background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.4); transition: transform .2s;
  }
  .toggle.on { background: var(--switch-checked-track-color, var(--switch-checked-color, var(--wcs-device))); }
  .toggle.on .knob { transform: translateX(18px); }
  .toggle.pending { opacity: .6; }
  .toggle.pending .knob { animation: pulse 1s ease-in-out infinite; }
  .toggle:disabled { opacity: .4; cursor: default; }
  .toggle:focus-visible, .btn:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  @keyframes pulse { 50% { opacity: .4; } }
  .confirm { display: none; flex-basis: 100%; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
  .confirm-q { font-size: 0.9em; font-weight: 600; margin-right: auto; }
  .header.confirming .confirm { display: flex; }
  .btn {
    font: inherit; font-size: 0.85em; font-weight: 600; cursor: pointer;
    padding: 6px 12px; border-radius: 8px; border: 1px solid var(--wcs-muted);
    background: transparent; color: var(--primary-text-color);
  }
  .btn.danger { background: var(--wcs-crit); border-color: var(--wcs-crit); color: #fff; }

  /* ---- Details aufklappbar ---- */
  .details-toggle {
    display: flex; align-items: center; gap: 4px; margin: 10px 16px 0; padding: 4px 6px 4px 2px;
    font: inherit; font-size: 0.9em; font-weight: 500; cursor: pointer;
    border: none; border-radius: 6px; background: transparent; color: var(--secondary-text-color);
  }
  .details-toggle:hover { color: var(--primary-text-color); }
  .details-toggle:focus-visible { outline: 2px solid var(--primary-color); }
  .chevron { width: 20px; height: 20px; fill: currentColor; transform: rotate(-90deg); transition: transform .25s; }
  ha-card.expanded .chevron { transform: none; }
  .details { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .3s ease; }
  ha-card.expanded .details { grid-template-rows: 1fr; }
  .details-inner { overflow: hidden; min-height: 0; }
  @media (prefers-reduced-motion: reduce) {
    .details, .chevron, .toggle, .toggle .knob { transition: none; }
  }

  /* ---- Grafik ---- */
  .diagram { display: block; width: 100%; max-width: 460px; margin: 8px auto 0; padding: 0 12px; box-sizing: border-box; }
  .diagram [data-click] { cursor: pointer; }
  .caption { font-size: 12px; font-weight: 600; text-anchor: middle; }
  .caption.start { text-anchor: start; }
  .caption.end { text-anchor: end; }
  .sub-caption { font-size: 9.5px; text-anchor: middle; fill: var(--secondary-text-color); }
  .shore-box .caption { fill: var(--wcs-grid); }
  .load-box .caption { fill: var(--wcs-load); }
  .battery-caption { fill: var(--wcs-battery); text-anchor: start; }
  .device-caption { fill: var(--secondary-text-color); font-weight: 500; }
  .badge { fill: transparent; }
  .diagram[data-mode="assist"] .badge { fill: var(--wcs-assist); }
  .diagram[data-mode="assist"] .device-caption { fill: #fff; font-weight: 700; font-size: 11px; }

  .shore-box .case { fill: color-mix(in srgb, var(--wcs-grid) 18%, transparent); stroke: var(--wcs-grid); stroke-width: 2.5; }
  .plug { fill: none; stroke: var(--wcs-grid); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  .shore-box, .shore-box * { transition: opacity .3s; }
  .shore-box.inactive { opacity: .35; }
  .shore-box.inactive .sub-caption { opacity: 1; }
  .load-box .case { fill: color-mix(in srgb, var(--wcs-load) 18%, transparent); stroke: var(--wcs-load); stroke-width: 2.5; }
  .socket { fill: none; stroke: var(--wcs-load); stroke-width: 2.5; }
  .pin { fill: var(--wcs-load); }
  .earth { stroke: var(--wcs-load); stroke-width: 2.5; stroke-linecap: round; }

  .flange { fill: #5f6368; }
  .hole { fill: var(--card-background-color, #fff); }
  .gland { fill: #26282b; }
  .body { fill: var(--wcs-device); }
  .top { fill: var(--wcs-device-top); }
  .brand { fill: #fff; font-size: 15px; font-weight: 800; font-style: italic; }
  .sub-brand { fill: rgba(255,255,255,.9); font-size: 9px; font-weight: 600; }
  .strip { fill: rgba(255,255,255,.85); }
  .sine { fill: none; stroke: #333; stroke-width: 1.4; }
  .load-track { fill: rgba(0,0,0,.15); }
  .load-fill { fill: var(--wcs-device); transition: width .5s; }
  .load-fill.high { fill: var(--wcs-warn); }
  .front { fill: #1d1f21; }
  .vents { stroke: #3d4144; stroke-width: 3; stroke-linecap: round; }
  .led { fill: rgba(0,0,0,.35); transition: fill .3s; }
  .led-grid.on { fill: var(--wcs-grid); }
  .led-inv.on { fill: var(--wcs-load); }
  .led-chg.on { fill: var(--wcs-battery); }
  .led-chg.blink { fill: var(--wcs-battery); animation: blink 2s steps(2) infinite; }
  .diagram[data-mode="off"] .device, .diagram[data-mode="off"] .load-box { opacity: .4; }

  .batt .case { fill: color-mix(in srgb, var(--wcs-battery) 12%, transparent); stroke: var(--wcs-battery); stroke-width: 2.5; }
  .batt .cap { fill: var(--wcs-battery); }
  .batt .fill { fill: color-mix(in srgb, var(--wcs-battery) 45%, transparent); transition: height .5s, y .5s; }
  .batt.low .fill { fill: color-mix(in srgb, var(--wcs-crit) 55%, transparent); }
  .batt .bolt { fill: var(--wcs-battery); opacity: 0; transition: opacity .3s; }
  .batt.charging .bolt { opacity: 1; }
  .soc-text { font-size: 13px; font-weight: 700; text-anchor: middle; fill: var(--primary-text-color); }

  .flow-label { font-size: 10px; font-weight: 600; text-anchor: middle; }
  .shore-label { fill: var(--wcs-grid); }
  .load-label { fill: var(--wcs-load); }
  .battery-label { fill: var(--wcs-battery); }
  .flow-label.left { text-anchor: end; }
  .flow-label.right { text-anchor: start; }
  .diagram[data-mode="assist"] .battery-label { fill: var(--wcs-assist); }
  .flow-label.l2 { font-size: 9px; font-weight: 500; opacity: .85; }
  .limit-label { fill: var(--wcs-assist); font-size: 9px; font-weight: 700; opacity: 0; }
  .limit-label.show { opacity: 1; }

  .wire path { fill: none; stroke-width: 3.5; stroke-linejoin: round; stroke-linecap: round; }
  .wire .base { stroke: var(--wcs-muted); }
  .wire.active.shore .base { stroke: color-mix(in srgb, var(--wcs-grid) 35%, transparent); }
  .wire.active.load .base { stroke: color-mix(in srgb, var(--wcs-load) 35%, transparent); }
  .wire.active.battery .base { stroke: color-mix(in srgb, var(--wcs-battery) 35%, transparent); }
  .wire.active.battery.assist .base { stroke: color-mix(in srgb, var(--wcs-assist) 35%, transparent); }
  .wire .dash { opacity: 0; stroke-dasharray: 3 11; }
  .wire.active .dash { opacity: 1; animation: flow var(--speed, 2s) linear infinite; }
  .wire.shore .dash { stroke: var(--wcs-grid); }
  .wire.load .dash { stroke: var(--wcs-load); }
  .wire.battery .dash { stroke: var(--wcs-battery); }
  .wire.battery.assist .dash { stroke: var(--wcs-assist); }
  .wire.reverse .dash { animation-direction: reverse; }
  @keyframes flow { to { stroke-dashoffset: -14; } }
  @keyframes blink { 50% { fill: rgba(0,0,0,.35); } }
  @media (prefers-reduced-motion: reduce) {
    .wire.active .dash { animation: none; stroke-dasharray: none; }
  }

  /* ---- Hinweis Netz + Batterie ---- */
  .assist-banner {
    display: none; align-items: center; gap: 10px;
    margin: 10px 16px 0; padding: 8px 12px;
    border-radius: var(--ha-card-border-radius, 12px);
    background: color-mix(in srgb, var(--wcs-assist) 14%, var(--card-background-color, transparent));
    border-left: 4px solid var(--wcs-assist);
    color: var(--primary-text-color);
  }
  .assist-banner.show { display: flex; }
  .assist-banner ha-icon { color: var(--wcs-assist); --mdc-icon-size: 24px; flex: none; }
  .assist-title { font-weight: 600; font-size: 0.9em; color: var(--wcs-assist); }
  .assist-sum { font-size: 0.85em; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }

  /* ---- Werte ---- */
  .groups {
    display: grid; grid-template-columns: 1fr 1fr;
    gap: 8px; padding: 12px 16px 0;
  }
  @container (max-width: 360px) {
    .groups { grid-template-columns: 1fr; }
  }
  .group {
    --c: var(--wcs-device);
    display: flex; flex-direction: column; gap: 6px; min-width: 0;
    padding: 10px 12px 12px;
    border-radius: var(--ha-card-border-radius, 12px);
    background: color-mix(in srgb, var(--c) 10%, var(--card-background-color, transparent));
    border-top: 4px solid var(--c);
    transition: opacity .3s;
  }
  .group.hidden, .pair.hidden, .bar.hidden, .bar-text.hidden { display: none; }
  .group.shore { --c: var(--wcs-grid); }
  .group.load { --c: var(--wcs-load); }
  .group.battery { --c: var(--wcs-battery); }
  .group.battery.low { --c: var(--wcs-crit); }
  .group.shore.inactive { opacity: .55; }
  .group.kombi[data-level="warning"] { --c: var(--wcs-warn); }
  .group.kombi[data-level="critical"] { --c: var(--wcs-crit); }
  .group-head {
    display: flex; align-items: center; gap: 6px;
    font-size: 0.85em; font-weight: 600; color: var(--c);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .group-head ha-icon { --mdc-icon-size: 20px; flex: none; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .val { cursor: pointer; min-width: 0; border-radius: 6px; }
  .val:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  .val.hidden { display: none; }
  .label { font-size: 0.75em; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .value { color: var(--primary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .num { font-size: 1.15em; font-weight: 600; font-variant-numeric: tabular-nums; }
  .primary .num { font-size: 1.75em; line-height: 1.15; }
  .val[data-key="state"] .num { font-size: 1.3em; line-height: 1.5; }
  ha-card[data-mode="assist"] .val[data-key="state"] .num { color: var(--wcs-assist); }
  .unit { margin-left: 3px; font-size: 0.85em; color: var(--secondary-text-color); }
  .val.unavailable .num { color: var(--disabled-text-color, #999); }
  .sub { font-size: 0.75em; color: var(--secondary-text-color); }
  .sub:empty { display: none; }
  /* Kombi aus / kein Landstrom: „nicht verfügbar“ nicht bei jedem Wert wiederholen */
  ha-card[data-mode="off"] .val.unavailable .sub, .group.shore.inactive .val.unavailable .sub { display: none; }
  .group.kombi:not([data-level="ok"]) .val[data-key^="temp"] .sub { color: var(--c); font-weight: 600; }
  .group.battery.assist .val[data-key="bat_current"] .sub { color: var(--wcs-assist); font-weight: 600; }
  .group.battery.low .val[data-key="soc"] .sub { color: var(--wcs-crit); font-weight: 600; }
  .bar { height: 6px; border-radius: 3px; background: var(--wcs-muted); overflow: hidden; margin-top: 2px; }
  .bar-fill { height: 100%; width: 0; background: var(--c); border-radius: 3px; transition: width .5s; }
  .bar.full .bar-fill { background: var(--wcs-assist); }
  .bar-text { font-size: 0.75em; color: var(--secondary-text-color); margin-top: -2px; }
`;

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

// -------------------------------------------------------------------- register

if (!customElements.get("wcs-kombi-card")) {
  customElements.define("wcs-kombi-card", WcsKombiCard);
}
if (!customElements.get("wcs-kombi-card-editor")) {
  customElements.define("wcs-kombi-card-editor", WcsKombiCardEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "wcs-kombi-card")) {
  window.customCards.push({
    type: "wcs-kombi-card",
    name: "WCS Kombi Card",
    description: "Energiefluss der WCS Kombi (Wechselrichter/Ladegerät): Landstrom, AC-Verbraucher, Batterie.",
    preview: true,
    documentationURL: "https://github.com/abcklaus/wcscombi-card",
  });
}

console.info(
  `%c WCS-KOMBI-CARD %c v${CARD_VERSION} `,
  "color:#fff;background:#6abf2e;font-weight:700;",
  "color:#6abf2e;background:#fff;font-weight:700;"
);
