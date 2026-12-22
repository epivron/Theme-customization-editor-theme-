(() => {
  const ID = "com.theme.surmesure";
  const THEME = "surmesure";
  const CMD = "theme-surmesure";

  // [clé, libellé, tags Lezer correspondants]
  const SYNTAX = [
    ["keyword", "Mots-clés", (t) => [t.keyword]],
    ["function", "Fonctions", (t) => [t.function(t.variableName), t.function(t.propertyName), t.macroName]],
    ["variable", "Variables", (t) => [t.variableName]],
    ["property", "Propriétés", (t) => [t.propertyName]],
    ["string", "Chaînes de caractères", (t) => [t.string, t.special(t.string), t.character]],
    ["regexp", "Regex et échappements", (t) => [t.regexp, t.escape]],
    ["number", "Nombres", (t) => [t.number, t.color]],
    ["constant", "Booléens et constantes", (t) => [t.bool, t.null, t.atom, t.constant(t.variableName)]],
    ["comment", "Commentaires", (t) => [t.comment, t.meta]],
    ["operator", "Opérateurs", (t) => [t.operator]],
    ["punctuation", "Ponctuation et parenthèses", (t) => [t.punctuation]],
    ["type", "Types et classes", (t) => [t.typeName, t.className, t.namespace, t.labelName]],
    ["tag", "Balises HTML/XML", (t) => [t.tagName]],
    ["attribute", "Attributs", (t) => [t.attributeName]],
    ["heading", "Titres Markdown", (t) => [t.heading]],
    ["link", "Liens", (t) => [t.link, t.url]],
    ["invalid", "Erreurs de syntaxe", (t) => [t.invalid]],
  ];
  const UI = [
    ["background", "Fond de l’éditeur"],
    ["foreground", "Texte par défaut"],
    ["cursor", "Curseur"],
    ["selection", "Sélection"],
    ["activeLine", "Ligne active"],
    ["gutter", "Fond de la marge"],
    ["lineNumber", "Numéros de ligne"],
  ];
  const KEYS = [...SYNTAX, ...UI].map((f) => f[0]);
  const preset = (list) => Object.fromEntries(list.split(" ").map((c, i) => [KEYS[i], c]));
  const DARK = preset("#c678dd #61afef #e06c75 #f0a1a8 #98c379 #56b6c2 #d19a66 #ff9e64 #7f848e #89ddff #abb2bf #e5c07b #f7768e #d7ba7d #ff7ab2 #4fc1ff #ff5555 #282c34 #abb2bf #528bff #3e4451 #2c313c #21252b #636d83");
  const LIGHT = preset("#cf222e #8250df #953800 #0550ae #0a3069 #116329 #0550ae #b35900 #6e7781 #a40e26 #57606a #7d4e00 #116329 #6639ba #0550ae #0969da #d1242f #ffffff #24292f #0969da #b6d6fd #e2e8f0 #f6f8fa #8c959f");

  // Ramène rgb()/hsl() à #rrggbb (rgba() si la couleur est transparente)
  const ctx = document.createElement("canvas").getContext("2d");
  const normalize = (color) => {
    ctx.fillStyle = "#000";
    ctx.fillStyle = color;
    return ctx.fillStyle;
  };
  // La ligne active doit rester translucide, sinon elle masque la sélection
  const soft = (color) => {
    const v = normalize(color);
    return v[0] === "#" ? v + "80" : v;
  };
  const isDark = (color) => {
    const v = normalize(color);
    const [r, g, b] = v[0] === "#"
      ? [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16))
      : v.match(/[\d.]+/g).map(Number);
    return r * 0.299 + g * 0.587 + b * 0.114 < 128;
  };

  const SAMPLE = `«comment // Touchez un mot pour le colorer»
«keyword import» { «variable lire» } «keyword from» «string "fs"»;

«keyword class» «type Compteur» {
  «function ajouter»(«variable n») {
    «keyword this».«property total» += «variable n» * «number 42»;
    «keyword return» «constant true»;
  }
}
«variable texte».«function split»(«regexp /\\s+\\n/»);
&lt;«tag a» «attribute href»=«string "#"»&gt;
«heading # Titre»  «link https://acode.app»
«invalid @erreur»`;

  const span = (k, text) => `<span data-k="${k}">${text}</span>`;
  const render = (line) => line.split(/(«[^»]*»|&\w+;)/).map((part, i) => {
    if (i % 2 === 0) {
      return part.replace(/(\+=|[=*])|[{}()[\];.,]/g, (m, op) => span(op ? "operator" : "punctuation", m));
    }
    const token = part.match(/«(\w+) (.*)»/);
    return token ? span(token[1], token[2]) : part;
  }).join("");

  const CSS = `
.tsm{height:100%;overflow:auto;box-sizing:border-box;padding-bottom:32px;color:var(--primary-text-color)}
.tsm pre{position:sticky;top:0;z-index:1;margin:0;padding:8px 0;max-height:42vh;overflow:auto;font:13px/1.7 monospace}
.tsm pre div{white-space:pre;width:max-content;min-width:100%;padding-right:12px;box-sizing:border-box}
.tsm em{display:inline-block;width:3ch;margin-right:8px;padding:0 4px;text-align:right;font-style:normal}
.tsm h3{margin:20px 16px 8px;font-size:15px}
.tsm .row{display:flex;align-items:center;gap:12px;width:100%;min-height:48px;padding:6px 16px;border:0;border-bottom:1px solid var(--border-color);background:none;color:inherit;font:inherit;text-align:left}
.tsm .row i{width:30px;height:30px;border-radius:6px;border:2px solid var(--border-color)}
.tsm .row b{flex:1;font-weight:normal}
.tsm .row code{font-size:12px;opacity:.7}
.tsm .act{display:block;width:calc(100% - 32px);margin:12px 16px;padding:12px;border-radius:6px;border:1px solid var(--border-color);background:var(--secondary-color);color:var(--secondary-text-color);font:inherit}`;

  const app = {
    init($page) {
      this.themes = acode.require("editorThemes");
      if (!this.themes) {
        acode.require("toast")?.("Thème sur mesure : mettez Acode à jour (version CodeMirror requise).", 5000);
        return;
      }
      const settings = acode.require("settings");
      this.colors = { ...DARK, ...settings.value[ID]?.colors };
      this.register();

      const preview = SAMPLE.split("\n")
        .map((line, i) => `<div><em data-k="lineNumber">${i + 1}</em>${render(line)}</div>`)
        .join("");
      const rows = (list) => list
        .map(([k, label]) => `<button class="row" data-row="${k}"><i></i><b>${label}</b><code></code></button>`)
        .join("");

      this.root = document.createElement("div");
      this.root.className = "tsm";
      this.root.innerHTML = `<style>${CSS}</style><pre>${preview}</pre>
        <button class="act" data-act="use">Utiliser mon thème</button>
        <h3>Couleurs du code</h3>${rows(SYNTAX)}
        <h3>Couleurs de l’éditeur</h3>${rows(UI)}
        <h3>Repartir d’un modèle</h3>
        <button class="act" data-act="dark">Modèle sombre</button>
        <button class="act" data-act="light">Modèle clair</button>`;
      this.root.onclick = (e) => {
        const el = e.target.closest("[data-k],[data-row],[data-act]");
        if (!el) return;
        const { k, row, act } = el.dataset;
        if (act) this.action(act);
        else this.pick(row || k);
      };
      this.page = $page;
      $page.appendBody(this.root);

      acode.require("commands")?.addCommand({
        name: CMD,
        description: "Thème sur mesure : choisir les couleurs",
        exec: () => {
          this.open();
          return true;
        },
      });

      // Au démarrage, réactive le thème s'il était sélectionné
      const restore = () => {
        try {
          if (settings.value.editorTheme === THEME) this.apply();
        } catch (_) {
          // éditeur pas encore prêt : nouvel essai après le délai
        }
      };
      restore();
      this.timer = setTimeout(restore, 2000);
    },

    build() {
      const { cm, createTheme, createHighlightStyle } = this.themes;
      const c = this.colors;
      const line = soft(c.activeLine);
      return createTheme({
        dark: isDark(c.background),
        highlightStyle: createHighlightStyle(
          SYNTAX.map(([key, , tags]) => ({ tag: tags(cm.tags), color: c[key] })),
        ),
        styles: {
          "&": { color: c.foreground, backgroundColor: c.background },
          ".cm-content": { caretColor: c.cursor },
          ".cm-cursor, .cm-dropCursor": { borderLeftColor: c.cursor },
          "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": { backgroundColor: c.selection },
          ".cm-gutters": { backgroundColor: c.gutter, color: c.lineNumber, border: "none" },
          ".cm-activeLine": { backgroundColor: line },
          ".cm-activeLineGutter": { backgroundColor: line, color: c.foreground },
          ".cm-tooltip": { backgroundColor: c.gutter, color: c.foreground, border: `1px solid ${c.selection}` },
        },
      });
    },

    register() {
      const c = this.colors;
      const dark = isDark(c.background);
      this.themes.unregister(THEME);
      this.themes.register({
        id: THEME,
        caption: "Mon thème sur mesure",
        dark,
        getExtension: () => this.build(),
        config: { name: THEME, dark, ...c, class: c.type },
      });
    },

    apply() {
      this.register();
      const settings = acode.require("settings");
      // Aller-retour : force tous les éditeurs ouverts à recharger les couleurs
      settings.update({ editorTheme: "one_dark" }, false, false);
      settings.update({ editorTheme: THEME }, false);
      this.themes.apply(THEME);
    },

    save() {
      const settings = acode.require("settings");
      settings.value[ID] = { colors: this.colors };
      settings.update(false);
    },

    paint() {
      const c = this.colors;
      const pre = this.root.querySelector("pre");
      pre.style.background = c.background;
      pre.style.color = c.foreground;
      this.root.querySelectorAll("[data-k]").forEach((el) => { el.style.color = c[el.dataset.k]; });
      pre.querySelectorAll("em").forEach((el) => { el.style.background = c.gutter; });
      pre.children[5].style.background = soft(c.activeLine);
      const selected = pre.querySelector('[data-k="property"]');
      selected.style.background = c.selection;
      selected.style.borderRight = `2px solid ${c.cursor}`;
      this.root.querySelectorAll("[data-row]").forEach((row) => {
        const value = c[row.dataset.row];
        row.querySelector("i").style.background = value;
        row.querySelector("code").textContent = value;
      });
    },

    async pick(key) {
      try {
        this.colors[key] = normalize(await acode.require("colorPicker")(this.colors[key]));
      } catch (_) {
        return; // sélection annulée
      }
      this.save();
      this.paint();
      this.apply();
    },

    async action(act) {
      if (act !== "use") {
        const ok = await acode.require("confirm")("Modèle", "Remplacer toutes vos couleurs par ce modèle ?");
        if (!ok) return;
        this.colors = { ...(act === "dark" ? DARK : LIGHT) };
        this.save();
        this.paint();
      }
      this.apply();
      acode.require("toast")?.("Thème appliqué", 2000);
    },

    open() {
      if (!this.root) return;
      this.paint();
      this.page.show();
    },

    destroy() {
      clearTimeout(this.timer);
      acode.require("commands")?.removeCommand(CMD);
      this.root?.remove();
      this.page?.hide();
      this.themes?.unregister(THEME);
    },
  };

  acode.setPluginInit(ID, (baseUrl, $page) => app.init($page), {
    list: [{ key: "open", text: "Personnaliser les couleurs" }],
    cb: () => app.open(),
  });
  acode.setPluginUnmount(ID, () => app.destroy());
})();
