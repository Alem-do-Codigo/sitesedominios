// Lista de fontes disponível em todo o editor — usada tanto pelos campos de
// título/descrição das seções (FontFamilyInput, em SectionBuilder.jsx) quanto
// pelo seletor de fonte do editor de texto rico (RichTextEditor.jsx) e pelos
// editores de Textos Legais (ProjectSettings.jsx), pra manter as mesmas opções
// em todo lugar.
export const FONT_LIST = [
  { label: "Padrão da Seção", value: "" },
  { label: "★ Primário", value: "Primary" },
  { label: "★ Secundário", value: "Secondary" },
  { label: "Inter", value: "Inter" },
  { label: "Roboto", value: "Roboto" },
  { label: "Open Sans", value: "Open Sans" },
  { label: "Montserrat", value: "Montserrat" },
  { label: "Poppins", value: "Poppins" },
  { label: "Playfair Display", value: "Playfair Display" },
  { label: "Lora", value: "Lora" },
  { label: "Oswald", value: "Oswald" },
  { label: "Merriweather", value: "Merriweather" },
  { label: "System UI", value: "system-ui" },
];

export const GOOGLE_FONT_NAMES = FONT_LIST
  .filter((f) => f.value && !["Primary", "Secondary", "system-ui", ""].includes(f.value))
  .map((f) => f.value);

// Injeta o <link> do Google Fonts uma única vez, não importa qual tela monta
// primeiro (editor de seções, editor de texto rico, ou Configurações).
export const ensureGoogleFontsLoaded = () => {
  if (typeof document === "undefined" || document.getElementById("sb-font-preview")) return;
  const link = document.createElement("link");
  link.id = "sb-font-preview";
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?${GOOGLE_FONT_NAMES.map((n) => `family=${n.replace(/ /g, "+")}`).join("&")}&display=swap`;
  document.head.appendChild(link);
};

// O editor de texto rico (Quill) permite escolher "★ Primário"/"★ Secundário"
// por trecho selecionado, gravando isso como `font-family: Primary` inline no
// HTML salvo — o que não é CSS válido por si só. Essa função resolve esses
// tokens pro nome real da fonte do projeto, direto na string de HTML, sempre
// que esse conteúdo é efetivamente renderizado (preview do editor, HTML
// publicado, modal de textos legais).
export const resolveFontTokens = (html, primaryFont, secondaryFont) => {
  if (!html || typeof html !== "string") return html;
  return html
    .replace(/font-family:\s*Primary\s*;?/gi, `font-family: '${primaryFont || "Roboto"}', sans-serif;`)
    .replace(/font-family:\s*Secondary\s*;?/gi, `font-family: '${secondaryFont || "Roboto"}', sans-serif;`);
};

// CSS que faz o HTML de um editor de texto rico (Quill) renderizar com a mesma
// formatação de onde foi escrito — parágrafos espaçados, listas com marcador,
// negrito/itálico/sublinhado/tachado e alinhamento — em qualquer lugar que
// exiba esse conteúdo fora do próprio editor (popups, seções de Texto
// Personalizado). `scope` é o seletor do container (ex: "#blx-legal-body").
export const getRichTextContentCss = (scope) => `
  ${scope} { word-break: break-word; overflow-wrap: break-word; }
  ${scope} p { margin: 0 0 1em 0; line-height: 1.7; }
  ${scope} ul, ${scope} ol { padding-left: 1.5em; margin: 0 0 1em 0; }
  ${scope} li { line-height: 1.7; margin-bottom: 0.25em; }
  ${scope} strong { font-weight: 700; }
  ${scope} em { font-style: italic; }
  ${scope} u { text-decoration: underline; }
  ${scope} s { text-decoration: line-through; }
  ${scope} .ql-align-center { text-align: center; }
  ${scope} .ql-align-right { text-align: right; }
  ${scope} .ql-align-justify { text-align: justify; }
`;
