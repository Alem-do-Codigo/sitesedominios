import React, { useState, useEffect, useCallback, useRef } from "react";
import { useTheme } from "../context/ThemeContext";
import ThemeToggle from "../components/ThemeToggle";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { createPortal } from "react-dom";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import SectionRenderer from "../components/SectionRenderer";
import MediaGallery from "../components/MediaGallery";
import IconPickerModal from "../components/IconPickerModal";
import { v4 as uuidv4 } from "uuid";
import { normalizeImageUrl, normalizeBankName, getFilenameFromUrl } from "../utils/urlUtils";
import * as LucideIcons from "lucide-react";
import ColorInput, { DeviceIndicator } from "../components/ColorInput";
import { publishSite } from "../utils/publishService";
import { FONT_LIST, ensureGoogleFontsLoaded } from "../utils/fontList";
import {
  ArrowLeft,
  Save,
  Loader,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  X,
  Layout,
  Grid3X3,
  BookOpen,
  ImageIcon,
  Type,
  Palette,
  Briefcase,
  GripVertical,
  Eye,
  EyeOff,
  ShieldCheck,
  Layers,
  FileText,
  Settings,
  MousePointer2,
  AlertCircle,
  CheckCircle,
  Image as LucideImage,
  Monitor,
  Smartphone,
  Search,
  MoreVertical,
  Compass,
  Grid,
  Columns,
  HelpCircle,
  MessageSquare,
  Edit2,
  Navigation,
  List,
  Info,
  Globe,
  Link,
  Pencil,
  User,
  ShoppingBag,
  MapPin,
} from "lucide-react";
import LoadingSpinner from "../components/LoadingSpinner";
import PublishOverlay from "../components/PublishOverlay";
import RichTextEditor from "../components/RichTextEditor";

// ==================== SECTION TEMPLATES ====================
const SECTION_TEMPLATES = {
  header_group: {
    label: "Cabeçalho (Modelo Padrão)",
    icon: "Palette",
    defaultData: {
      templateId: "",
    },
    defaultStyle: {
      paddingTop: "0px",
      paddingBottom: "0px",
      marginTop: "0px",
      marginBottom: "0px",
    },
  },
  footer_group: {
    label: "Rodapé (Modelo Padrão)",
    icon: "Palette",
    defaultData: {
      templateId: "",
    },
    defaultStyle: {
      paddingTop: "0px",
      paddingBottom: "0px",
      marginTop: "0px",
      marginBottom: "0px",
    },
  },
  top_bar: {
    label: "Faixa do Topo",
    icon: "Monitor",
    defaultData: {
      items: [
        { icon: "MapPin", text: "Local", iconColor: "#ffffff" },
        { icon: "Phone", text: "(000) 000 000 000", iconColor: "#ffffff" },
        { icon: "Mail", text: "contacto@exemplo.com", iconColor: "#ffffff" },
      ],
      socials: [
        { icon: "Facebook", url: "#" },
        { icon: "Instagram", url: "#" },
      ],
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#00b894",
      textColor: "#ffffff",
      paddingTop: "8px",
      paddingBottom: "8px",
      layout: "boxed",
      maxWidth: 1140,
    },
  },
  navbar: {
    label: "Menu / Navegação",
    icon: "Compass",
    defaultData: {
      logoUrl: "",
      menuId: "",
      navBtn1Text: "Entrar",
      navBtn1Link: "#",
      navBtn1Variant: "solid",
      navBtn2Text: "Cadastrar",
      navBtn2Link: "#",
      navBtn2Variant: "outline",
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#ffffff",
      textColor: "var(--editor-bg-primary)",
      paddingTop: "16px",
      paddingBottom: "16px",
      layout: "boxed",
      maxWidth: 1140,
      sticky: true,
      menuTextColor: "var(--editor-bg-primary)",
      menuBgColor: "transparent",
      menuHoverColor: "var(--primary-color)",
      menuHoverBgColor: "transparent",
      menuSelectedColor: "var(--primary-color)",
      menuSelectedBgColor: "transparent",
      menuItemRadius: "8px",
      menuItemBorderColor: "transparent",
      menuItemBorderWidth: "0px",
      navBtn1TextColor: "#ffffff",
      navBtn1BgColor: "var(--primary-color)",
      navBtn1BorderColor: "transparent",
      navBtn1BorderWidth: "0px",
      navBtn1Radius: "8px",
      navBtn2TextColor: "var(--primary-color)",
      navBtn2BgColor: "transparent",
      navBtn2BorderColor: "var(--primary-color)",
      navBtn2BorderWidth: "2px",
      navBtn2Radius: "8px",
      menuGap: "24px",
      menuHoverEffect: "none",
      logoMaxHeight: 40,
    },
  },
  header: {
    label: "Hero",
    icon: "Layout",
    defaultData: {
      miniTitle: "BEM-VINDO",
      title: "Hero",
      description:
        "Uma breve descrição sobre o conteúdo desta seção. Edite este texto pelo painel lateral.",
      imageUrl: "",
      ctaText: "Saiba Mais",
      ctaLink: "#",
      cta2Text: "",
      cta2Link: "",
      heroItems: [],
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#ffffff",
      gradientColors: ["#ffffff", "#f1f5f9"],
      gradientDirection: "135deg",
      textColor: "#333333",
      paddingTop: "80px",
      paddingRight: "48px",
      paddingBottom: "80px",
      paddingLeft: "48px",
      marginTop: "0px",
      marginRight: "0px",
      marginBottom: "0px",
      marginLeft: "0px",
      layout: "boxed",
      maxWidth: 1140,
      headerImageScale: 1,
      showHeaderImageShadow: false,
      showHeaderImageRounded: false,
      headerImageRadius: 8,
      heroItemsIconSize: 22,
      heroItemsGap: 14,
    },
  },
  contact_form: {
    label: "Formulário de Contato",
    icon: "FileText",
    defaultData: {
      miniTitle: "FALE CONOSCO",
      title: "Formulário de Contato",
      description:
        "Uma breve descrição sobre o conteúdo desta seção. Edite este texto pelo painel lateral.",
      formId: "",
      ctaText: "",
      ctaLink: "#",
      heroItems: [],
      imageUrl: "",
      contactViewMode: "content", // 'content' (título/texto) | 'image' (imagem ao lado do formulário)
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#ffffff",
      gradientColors: ["#ffffff", "#f1f5f9"],
      gradientDirection: "135deg",
      textColor: "#333333",
      paddingTop: "80px",
      paddingRight: "48px",
      paddingBottom: "80px",
      paddingLeft: "48px",
      marginTop: "0px",
      marginRight: "0px",
      marginBottom: "0px",
      marginLeft: "0px",
      layout: "boxed",
      maxWidth: 1140,
      heroItemsIconSize: 22,
      heroItemsGap: 14,
    },
  },
  services: {
    label: "Serviços",
    icon: "Grid",
    defaultData: {
      miniTitle: "SERVIÇOS",
      title: "Serviços",
      subtitle: "Conheça o que oferecemos para sua empresa.",
      mediaType: "icon", // 'icon', 'image', 'none'
      cards: [
        {
          icon: "Globe",
          iconColor: "var(--primary-color)",
          title: "Sites Profissionais",
          description: "Desenvolvimento de sites modernos e responsivos.",
          imageUrl: "",
          buttonText: "Saiba Mais",
          buttonLink: "#",
        },
        {
          icon: "Smartphone",
          iconColor: "var(--primary-color)",
          title: "Aplicativos",
          description: "Apps mobile e web sob medida.",
          imageUrl: "",
          buttonText: "Saiba Mais",
          buttonLink: "#",
        },
        {
          icon: "Palette",
          iconColor: "var(--primary-color)",
          title: "Design",
          description: "Identidade visual e materiais gráficos.",
          imageUrl: "",
          buttonText: "Saiba Mais",
          buttonLink: "#",
        },
      ],
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#ffffff",
      gradientColors: ["#ffffff", "#e2e8f0"],
      gradientDirection: "180deg",
      textColor: "#333333",
      paddingTop: "80px",
      paddingRight: "48px",
      paddingBottom: "80px",
      paddingLeft: "48px",
      marginTop: "0px",
      marginRight: "0px",
      marginBottom: "0px",
      marginLeft: "0px",
      layout: "boxed",
      maxWidth: 1100,
      cardOpacity: 0.9,
    },
  },
  divided_services: {
    label: "Destaques Divididos",
    icon: "Columns",
    defaultData: {
      mediaType: "icon",
      cards: [
        {
          icon: "Zap",
          title: "Destaque 01",
          description: "Descrição detalhada do primeiro destaque oferecido.",
        },
        {
          icon: "Zap",
          title: "Destaque 02",
          description: "Descrição detalhada do segundo destaque oferecido.",
        },
        {
          icon: "Zap",
          title: "Destaque 03",
          description: "Descrição detalhada do terceiro destaque oferecido.",
        },
      ],
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#ffffff",
      cardBg: "#4c1d95",
      cardOpacity: 1,
      cardRadius: 8,
      cardPadding: "40px",
      cardInternalSpacing: "24px",
      cardBorderWidth: 0,
      cardBorderColor: "rgba(255,255,255,0.1)",
      cardTitleColor: "#ffffff",
      cardTitleSize: "24px",
      cardTitleFont: "inherit",
      cardTitleWeight: "700",
      cardDescColor: "rgba(255,255,255,0.8)",
      cardDescSize: "16px",
      cardDescFont: "inherit",
      cardDescWeight: "400",
      cardIconColor: "#ffffff",
      paddingTop: "60px",
      paddingRight: "48px",
      paddingBottom: "60px",
      paddingLeft: "48px",
      layout: "boxed",
      maxWidth: 1140,
      dividerColor: "rgba(255,255,255,0.2)",
      dividerWidth: "1px",
      showNumbers: true,
      numberColor: "rgba(255,255,255,0.05)",
    },
  },
  blog: {
    label: "Blog / Notícias",
    icon: "FileText",
    defaultData: {
      miniTitle: "POSTS RECENTES",
      title: "Blog",
      subtitle: "Últimas notícias e artigos.",
      count: 3,
      columns: 3,
      showExcerpt: true,
      excerptLength: 120,
      showCategory: true,
      readMoreText: "Leia Mais",
      posts: [],
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#ffffff",
      gradientColors: ["#ffffff", "var(--editor-text-main)"],
      gradientDirection: "180deg",
      textColor: "#333333",
    },
  },
  gallery: {
    label: "Galeria de Imagens",
    icon: "LucideImage",
    defaultData: {
      miniTitle: "PORTFÓLIO",
      title: "Galeria de Imagens",
      description: "Veja nossos trabalhos e projetos.",
      columns: 3,
      images: [],
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#ffffff",
      gradientColors: ["#ffffff", "#f1f5f9"],
      gradientDirection: "180deg",
      textColor: "#333333",
      paddingTop: "80px",
      paddingRight: "48px",
      paddingBottom: "80px",
      paddingLeft: "48px",
      marginTop: "0px",
      marginRight: "0px",
      marginBottom: "0px",
      marginLeft: "0px",
      layout: "boxed",
      maxWidth: 1100,
    },
  },
  faq: {
    label: "Perguntas Frequentes",
    icon: "HelpCircle",
    defaultData: {
      miniTitle: "DÚVIDAS",
      title: "Perguntas Frequentes",
      subtitle: "Tire suas dúvidas sobre nossos serviços.",
      items: [
        {
          title: "Qual é o prazo de entrega?",
          description:
            "O prazo padrão é de 5 a 10 dias úteis após a confirmação do pagamento.",
          icon: "ChevronDown",
        },
        {
          title: "Quais formas de pagamento são aceitas?",
          description: "Aceitamos cartão de crédito, boleto bancário e PIX.",
          icon: "ChevronDown",
        },
        {
          title: "É possível cancelar o serviço?",
          description:
            "Sim, o cancelamento pode ser feito em até 7 dias após a contratação.",
          icon: "ChevronDown",
        },
      ],
      columns: "1",
      mediaType: "icon",
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#ffffff",
      gradientColors: ["#ffffff", "var(--editor-text-main)"],
      gradientDirection: "180deg",
      textColor: "#333333",
      cardBg: "#ffffff",
      cardBorderColor: "#e2e8f0",
      cardBorderWidth: 1,
      cardRadius: 8,
      cardTitleColor: "var(--editor-bg-primary)",
      cardBodyColor: "#64748b",
      cardIconColor: "var(--editor-text-secondary)",
    },
  },
  testimonials: {
    label: "Testemunhos",
    icon: "MessageSquare",
    defaultData: {
      miniTitle: "TESTEMUNHOS",
      title: "Testemunhos",
      description: "Confira o que nossos clientes estão falando sobre nossos serviços e resultados.",
      mediaType: "image",
      testimonials: [
        {
          name: "Maria Silva",
          role: "CEO",
          company: "TechCorp",
          quote:
            "Excelente atendimento e resultado surpreendente. Recomendo a todos!",
          imageUrl: "",
        },
        {
          name: "João Santos",
          role: "Diretor",
          company: "Inovação Digital",
          quote:
            "Profissionais dedicados que realmente entendem do negócio. Superou nossas expectativas.",
          imageUrl: "",
        },
        {
          name: "Ana Costa",
          role: "Gerente",
          company: "StartupXYZ",
          quote:
            "Transformação completa na nossa presença digital. Resultados incríveis desde o primeiro mês.",
          imageUrl: "",
        },
        {
          name: "Carlos Oliveira",
          role: "Fundador",
          company: "MegaStore",
          quote:
            "Parceria de confiança e qualidade. Melhor investimento que fizemos.",
          imageUrl: "",
        },
      ],
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#f0f4f8",
      gradientColors: ["#f0f4f8", "#e2e8f0"],
      gradientDirection: "180deg",
      textColor: "#333333",
      accentColor: "#0d9488",
      paddingTop: "80px",
      paddingRight: "48px",
      paddingBottom: "80px",
      paddingLeft: "48px",
      marginTop: "0px",
      marginRight: "0px",
      marginBottom: "0px",
      marginLeft: "0px",
      layout: "boxed",
      maxWidth: 1100,
    },
  },
  custom_footer: {
    label: "Rodapé Customizado",
    icon: "Layout",
    defaultData: {
      columns: [
        {
          id: "col-1",
          type: "info",
          logoUrl: "",
          description:
            "Uma breve descrição sobre sua empresa e o que ela faz de melhor.",
          showSocials: true,
          socials: [
            { icon: "Facebook", url: "#" },
            { icon: "Instagram", url: "#" },
            { icon: "Twitter", url: "#" },
            { icon: "Youtube", url: "#" },
          ],
        },
        {
          id: "col-2",
          type: "menu",
          title: "",
          menuId: "",
        },
      ],
      rowGap: "20px",
      columnGap: "40px",
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#000000",
      textColor: "#ffffff",
      paddingTop: "80px",
      paddingBottom: "60px",
      paddingLeft: "40px",
      paddingRight: "40px",
      layout: "boxed",
      maxWidth: 1140,
      titleColor: "#ffffff",
      titleFontSize: "20px",
      descriptionColor: "#9ca3af",
      descriptionFontSize: "15px",
      linkColor: "#d1d5db",
      linkHoverColor: "var(--primary-color)",
      linkFontSize: "15px",
    },
  },
  store_header: {
    label: "Cabeçalho da Loja",
    icon: "ShoppingBag",
    defaultData: {
      logoType: "image",
      logoUrl: "",
      logoText: "",
      showSearch: true,
      searchPlaceholder: "O que você procura?",
      showCategories: true,
      showAuth: true,
      showCart: true,
      showCepCheck: false,
      storePageSlug: "loja",
    },
    defaultStyle: {
      backgroundColor: "#ffffff",
      textColor: "#1e293b",
      accentColor: "var(--primary-color)",
      sticky: true,
      maxWidth: 1140,
      logoMaxHeight: 36,
      paddingTop: "16px",
      paddingBottom: "16px",
      paddingLeft: "20px",
      paddingRight: "20px",
      categoriesTextColor: "#1e293b",
      categoriesFontWeight: "600",
      categoriesFontFamily: "",
      authGreetingColor: "#64748b",
      authTextColor: "#1e293b",
      authFontWeight: "700",
      authFontFamily: "",
      authIconColor: "var(--primary-color)",
      authIconTextColor: "#ffffff",
      searchBgColor: "#f8fafc",
      searchBorderColor: "#e2e8f0",
      searchBorderRadius: "8px",
      searchBorderWidth: "1px",
      searchTextColor: "#1e293b",
      searchPlaceholderColor: "#94a3b8",
      searchFontFamily: "",
      searchFontWeight: "400",
      cepCheckTextColor: "#1e293b",
      cepCheckFontWeight: "600",
      cartIcon: "ShoppingBag",
      cartIconSize: 22,
    },
  },
  store_virtual: {
    label: "Listar Produtos",
    icon: "",
    defaultData: {
      count: 8,
      filter: "all",
      buttonText: "Ver Produto",
      showDiscountBadge: true,
      showTag: true,
      showBrand: false,
      showOldPrice: true,
      showSidebarFilters: false,
    },
    defaultStyle: {
      paddingTop: "80px",
      paddingBottom: "80px",
      backgroundColor: "#ffffff",
      textColor: "var(--editor-bg-primary)",
      accentColor: "var(--primary-color)",
      columns: 4,
    },
  },
  rich_text: {
    label: "Texto Personalizado",
    icon: "Type",
    defaultData: {
      content: "<p>Digite seu conteúdo aqui. Use a barra de ferramentas para <strong>formatar</strong> o texto, adicionar <em>ênfase</em>, listas e muito mais.</p>",
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#ffffff",
      textColor: "#1e293b",
      paddingTop: "60px",
      paddingRight: "48px",
      paddingBottom: "60px",
      paddingLeft: "48px",
      marginTop: "0px",
      marginRight: "0px",
      marginBottom: "0px",
      marginLeft: "0px",
      layout: "boxed",
      maxWidth: 900,
      fontSize: "16px",
      contentAlign: "left",
    },
  },
  article: {
    label: "Artigo",
    icon: "BookOpen",
    defaultData: {
      title: "Título do Artigo",
      content: "<p>Este é o conteúdo completo do artigo. Quando a página for carregada, o texto do post será exibido aqui com toda a formatação original.</p>",
      imageUrl: "",
      showDate: true,
      showCategory: true,
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#ffffff",
      textColor: "#1e293b",
      paddingTop: "60px",
      paddingRight: "48px",
      paddingBottom: "80px",
      paddingLeft: "48px",
      marginTop: "0px",
      marginRight: "0px",
      marginBottom: "0px",
      marginLeft: "0px",
      layout: "boxed",
      maxWidth: 860,
      fontSize: "17px",
      imageRadius: "12px",
    },
  },
  product_detail: {
    label: "Detalhe do Produto",
    icon: "ShoppingBag",
    defaultData: {
      title: "Nome do Produto",
      content: "<p>A descrição completa do produto será exibida aqui.</p>",
      imageUrl: "",
      buttonText: "Comprar",
    },
    defaultStyle: {
      backgroundColor: "#ffffff",
      textColor: "#1e293b",
      accentColor: "var(--primary-color)",
      paddingTop: "60px",
      paddingRight: "48px",
      paddingBottom: "80px",
      paddingLeft: "48px",
      maxWidth: 1140,
    },
  },
  bancos: {
    label: "Bancos (Parceiros)",
    icon: "Briefcase",
    defaultData: {
      miniTitle: "NOSSOS PARCEIROS",
      title: "Bancos Parceiros",
      description: "Trabalhamos com as principais instituições financeiras para oferecer as melhores taxas de crédito.",
      images: [
        { url: "https://placehold.co/180x80/e2e8f0/94a3b8?text=Ita%C3%BA", alt: "Itaú" },
        { url: "https://placehold.co/180x80/e2e8f0/94a3b8?text=Bradesco", alt: "Bradesco" },
        { url: "https://placehold.co/180x80/e2e8f0/94a3b8?text=Santander", alt: "Santander" },
        { url: "https://placehold.co/180x80/e2e8f0/94a3b8?text=Banco+do+Brasil", alt: "Banco do Brasil" },
        { url: "https://placehold.co/180x80/e2e8f0/94a3b8?text=Caixa", alt: "Caixa" },
        { url: "https://placehold.co/180x80/e2e8f0/94a3b8?text=Sicoob", alt: "Sicoob" },
      ],
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#ffffff",
      textColor: "#333333",
      paddingTop: "60px",
      paddingRight: "48px",
      paddingBottom: "60px",
      paddingLeft: "48px",
      marginTop: "0px",
      marginRight: "0px",
      marginBottom: "0px",
      marginLeft: "0px",
      layout: "boxed",
      maxWidth: 1100,
      imageHeight: 60,
      imageWidth: 140,
      galleryRadius: 8,
      carouselSpeed: 20,
      logoBg: "#f8fafc",
      logoBorderWidth: 1,
      logoBorderColor: "#e2e8f0",
    },
  },
  carrocel_imagens: {
    label: "Carrocel de Imagens",
    icon: "Sliders",
    defaultData: {
      miniTitle: "GALERIA",
      title: "Carrocel de Imagens",
      description: "Confira as imagens em destaque no nosso carrocel.",
      images: [
        { url: "https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+1", alt: "Imagem 1" },
        { url: "https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+2", alt: "Imagem 2" },
        { url: "https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+3", alt: "Imagem 3" },
        { url: "https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+4", alt: "Imagem 4" },
        { url: "https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+5", alt: "Imagem 5" },
        { url: "https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+6", alt: "Imagem 6" },
      ],
    },
    defaultStyle: {
      backgroundType: "solid",
      backgroundColor: "#ffffff",
      textColor: "#333333",
      paddingTop: "60px",
      paddingRight: "48px",
      paddingBottom: "60px",
      paddingLeft: "48px",
      marginTop: "0px",
      marginRight: "0px",
      marginBottom: "0px",
      marginLeft: "0px",
      layout: "boxed",
      maxWidth: 1100,
      imageHeight: 60,
      imageWidth: 140,
      galleryRadius: 8,
      carouselSpeed: 20,
      logoBg: "#f8fafc",
      logoBorderWidth: 1,
      logoBorderColor: "#e2e8f0",
    },
  },
};

// ==================== TOGGLE COMPONENT ====================
const Toggle = ({ label, checked, onChange }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "12px",
      marginBottom: "12px",
    }}
  >
    {label && (
      <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--editor-text-secondary)" }}>
        {label}
      </span>
    )}
    <button
      onClick={() => onChange(!checked)}
      style={{
        width: "36px",
        height: "20px",
        flexShrink: 0,
        borderRadius: "50px",
        background: checked ? "var(--primary-color)" : "var(--editor-bg-primary)",
        position: "relative",
        cursor: "pointer",
        border: "1px solid var(--editor-border)",
        transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
        padding: 0,
        outline: "none",
      }}
    >
      <div
        style={{
          width: "14px",
          height: "14px",
          background: "white",
          borderRadius: "50%",
          position: "absolute",
          top: "2px",
          left: checked ? "18px" : "2px",
          transition: "left 0.2s",
          boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
        }}
      />
    </button>
  </div>
);

// ==================== LEGAL DOC SELECTOR ====================
// Sub-seletor mostrado quando "Ação ao clicar" = "Documentos Legais" — usado nos 3 lugares
// que têm esse seletor de link (CTA de seções, botão de card, itens de link do rodapé).
// Aponta pro mesmo conteúdo editado em Configurações > Textos Legais, aberto via popup
// (window.blxOpenLegal no site publicado — ver src/utils/htmlGenerator.js).
const LEGAL_DOC_OPTIONS = [
  { value: "privacy", label: "Política de Privacidade" },
  { value: "terms", label: "Termos de Uso" },
  { value: "cookies", label: "Política de Cookies" },
];
const LegalDocSelector = ({ value, onChange, style }) => (
  <select value={value || "privacy"} onChange={(e) => onChange(e.target.value)} style={style}>
    {LEGAL_DOC_OPTIONS.map((opt) => (
      <option key={opt.value} value={opt.value}>{opt.label}</option>
    ))}
  </select>
);

// ==================== NUMBER INPUT ====================
const NumberInput = ({ value, onChange, min, max, style, ...props }) => {
  // Usa input de texto (não type="number") pra permitir digitar "-" no início
  // sem o navegador zerar o campo a cada tecla (bug conhecido de <input type="number">
  // controlado: um "-" sozinho não é um número válido, então e.target.value vira "").
  const handleTextChange = (e) => {
    const raw = e.target.value;
    // Aceita vazio, "-", ou um número (com sinal e decimal) enquanto digita
    if (raw === "" || raw === "-" || /^-?\d*\.?\d*$/.test(raw)) {
      onChange({ target: { value: raw } });
    }
  };
  const handleBlur = () => {
    if (value === "" || value === "-" || value === undefined) return;
    let v = parseFloat(value);
    if (isNaN(v)) return;
    if (min !== undefined && v < min) v = min;
    if (max !== undefined && v > max) v = max;
    if (String(v) !== String(value)) onChange({ target: { value: v } });
  };
  return (
    <div
      style={{
        position: "relative",
        display: "inline-flex",
        width: style?.width || "100%",
        alignItems: "center",
      }}
    >
      <input
        type="text"
        inputMode="decimal"
        value={value}
        onChange={handleTextChange}
        onBlur={handleBlur}
        {...props}
        style={{
          ...style,
          width: "100%",
          paddingRight: "16px",
          appearance: "textfield",
          WebkitAppearance: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: "4px",
          top: "0",
          bottom: "0",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          opacity: 0.6,
        }}
      >
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            let v = parseFloat(value) || 0;
            if (max === undefined || v < max)
              onChange({ target: { value: v + 1 } });
          }}
          style={{
            background: "transparent",
            border: "none",
            padding: 0,
            margin: 0,
            color: "inherit",
            cursor: "pointer",
            height: "10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ChevronUp size={12} />
        </button>
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            let v = parseFloat(value) || 0;
            if (min === undefined || v > min)
              onChange({ target: { value: v - 1 } });
          }}
          style={{
            background: "transparent",
            border: "none",
            padding: 0,
            margin: 0,
            color: "inherit",
            cursor: "pointer",
            height: "10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ChevronDown size={12} />
        </button>
      </div>
    </div>
  );
};

// ColorInput and DeviceIndicator are now imported from ../components/ColorInput

// ==================== SLIDER INPUT ====================
const SliderInput = ({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  unit = "px",
  device,
}) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        {label && (
          <label
            style={{ fontSize: "11px", fontWeight: "600", color: "var(--editor-text-secondary)" }}
          >
            {label}
          </label>
        )}
        <DeviceIndicator device={device} />
      </div>
      <span style={{ fontSize: "11px", fontWeight: "600", color: "var(--editor-text-secondary)" }}>
        {unit}
      </span>
    </div>
    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{
          flex: 1,
          height: "4px",
          background: "var(--editor-border)",
          borderRadius: "5px",
          cursor: "pointer",
          appearance: "none",
          accentColor: "var(--primary-color)",
        }}
      />
      <NumberInput
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{
          width: "50px",
          padding: "6px 4px",
          background: "var(--editor-bg-primary)",
          border: "1px solid var(--editor-border)",
          borderRadius: "5px",
          fontSize: "12px",
          textAlign: "center",
          fontWeight: "700",
          color: "var(--editor-text-main)",
          outline: "none",
        }}
      />
    </div>
  </div>
);

// ==================== ALIGNMENT INPUT ====================
const AlignmentInput = ({ label, value, onChange }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
    {label && (
      <label style={{ fontSize: "11px", fontWeight: "600", color: "var(--editor-text-secondary)" }}>
        {label}
      </label>
    )}
    <div
      style={{
        display: "flex",
        gap: "6px",
        background: "var(--editor-bg-primary)",
        padding: "4px",
        borderRadius: "5px",
        border: "1px solid var(--editor-border)",
      }}
    >
      {[
        { id: "left", label: "Esquerda", icon: "AlignLeft" },
        { id: "center", label: "Centro", icon: "AlignCenter" },
        { id: "right", label: "Direita", icon: "AlignRight" },
      ].map((align) => {
        const Icon = LucideIcons[align.icon] || LucideIcons.AlignLeft;
        const isActive = (value || "center") === align.id;
        return (
          <button
            key={align.id}
            onClick={() => onChange(align.id)}
            style={{
              flex: 1,
              padding: "8px",
              fontSize: "10px",
              borderRadius: "5px",
              border: "none",
              cursor: "pointer",
              background: isActive ? "var(--editor-border)" : "transparent",
              color: isActive ? "var(--primary-color)" : "#64748b",
              fontWeight: "700",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "4px",
              transition: "all 0.2s",
            }}
          >
            <Icon size={14} />
            {align.label}
          </button>
        );
      })}
    </div>
  </div>
);

// ==================== FONT SIZE INPUT ====================
const FontSizeInput = ({
  label,
  value,
  onChange,
  min = 10,
  max = 100,
  device,
  unit = "px",
}) => {
  const parsed = parseInt(value);
  const val = !isNaN(parsed) ? parsed : 0;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          {label && (
            <label
              style={{ fontSize: "11px", fontWeight: "600", color: "var(--editor-text-secondary)" }}
            >
              {label}
            </label>
          )}
          <DeviceIndicator device={device} />
        </div>
        <span style={{ fontSize: "11px", fontWeight: "600", color: "var(--editor-text-secondary)" }}>
          {unit}
        </span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <input
          type="range"
          min={min}
          max={max}
          value={val}
          onChange={(e) =>
            onChange(e.target.value + (unit === "°" ? "" : unit))
          }
          style={{
            flex: 1,
            height: "4px",
            background: "var(--editor-border)",
            borderRadius: "5px",
            cursor: "pointer",
            appearance: "none",
            accentColor: "var(--primary-color)",
          }}
        />
        <NumberInput
          value={val}
          onChange={(e) =>
            onChange(e.target.value + (unit === "°" ? "" : unit))
          }
          style={{
            width: "50px",
            padding: "6px 4px",
            background: "var(--editor-bg-primary)",
            border: "1px solid var(--editor-border)",
            borderRadius: "5px",
            fontSize: "12px",
            textAlign: "center",
            fontWeight: "700",
            color: "var(--editor-text-main)",
            outline: "none",
          }}
        />
      </div>
    </div>
  );
};

// ==================== FONT FAMILY INPUT ====================
// FONT_LIST agora mora em src/utils/fontList.js — compartilhada com
// RichTextEditor.jsx e ProjectSettings.jsx, pra manter as mesmas opções de
// fonte em todo lugar (import feito no topo do arquivo).
ensureGoogleFontsLoaded();

const FontFamilyInput = ({ label, value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 200 });
  const triggerRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      const inTrigger = triggerRef.current && triggerRef.current.contains(e.target);
      const inDropdown = dropdownRef.current && dropdownRef.current.contains(e.target);
      if (!inTrigger && !inDropdown) setOpen(false);
    };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, [open]);

  const getFontStyle = (v) => {
    if (!v || ["Primary", "Secondary", "system-ui", ""].includes(v)) return {};
    return { fontFamily: `'${v}', sans-serif` };
  };

  const selected = FONT_LIST.find(f => f.value === (value || "")) || FONT_LIST[0];

  const handleOpen = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setCoords({ top: rect.bottom + 4, left: rect.left, width: rect.width });
    }
    setOpen(v => !v);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "12px" }}>
      {label && (
        <label style={{ fontSize: "11px", fontWeight: "600", color: "var(--editor-text-secondary)" }}>
          {label}
        </label>
      )}
      <div
        ref={triggerRef}
        onClick={handleOpen}
        style={{
          width: "100%",
          padding: "10px 12px",
          fontSize: "13px",
          border: "1px solid var(--editor-border)",
          borderRadius: "5px",
          background: "var(--editor-bg-primary)",
          color: "var(--editor-text-main)",
          cursor: "pointer",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          boxSizing: "border-box",
          userSelect: "none",
          ...getFontStyle(value),
        }}
      >
        <span>{selected.label}</span>
        <ChevronDown size={14} style={{ color: "var(--editor-text-secondary)", flexShrink: 0, transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
      </div>
      {open && createPortal(
        <div
          ref={dropdownRef}
          style={{
            position: "fixed",
            top: coords.top,
            left: coords.left,
            width: Math.max(coords.width, 220),
            zIndex: 99999,
            background: "var(--editor-bg-primary)",
            border: "1px solid var(--editor-border)",
            borderRadius: "5px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
            maxHeight: "300px",
            overflowY: "auto",
            padding: "4px",
          }}
        >
          {FONT_LIST.map((f) => {
            const isSelected = (value || "") === f.value;
            const isSpecial = ["", "inherit", "Primary", "Secondary"].includes(f.value);
            return (
              <div
                key={f.value}
                onClick={() => { onChange(f.value); setOpen(false); }}
                style={{
                  padding: "9px 12px",
                  borderRadius: "5px",
                  cursor: "pointer",
                  fontSize: isSpecial ? "12px" : "15px",
                  background: isSelected ? "var(--primary-color)" : "transparent",
                  color: isSelected ? "white" : "var(--editor-text-main)",
                  transition: "background 0.12s",
                  ...getFontStyle(f.value),
                }}
                onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = "var(--editor-bg-deep)"; }}
                onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = "transparent"; }}
              >
                {f.label}
              </div>
            );
          })}
        </div>,
        document.body
      )}
    </div>
  );
};

// ==================== FONT WEIGHT INPUT ====================
const FontWeightInput = ({ label, value, onChange }) => {
  const weights = [
    { label: "Herdar", value: "inherit" },
    { label: "100 - Thin", value: "100" },
    { label: "200 - Extra Light", value: "200" },
    { label: "300 - Light", value: "300" },
    { label: "400 - Normal", value: "400" },
    { label: "500 - Medium", value: "500" },
    { label: "600 - Semi Bold", value: "600" },
    { label: "700 - Bold", value: "700" },
    { label: "800 - Extra Bold", value: "800" },
    { label: "900 - Black", value: "900" },
  ];

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        marginBottom: "12px",
      }}
    >
      {label && (
        <label
          style={{ fontSize: "11px", fontWeight: "600", color: "var(--editor-text-secondary)" }}
        >
          {label}
        </label>
      )}
      <select
        value={value || "inherit"}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: "100%",
          padding: "10px 12px",
          fontSize: "13px",
          borderRadius: "5px",
          border: "1px solid var(--editor-border)",
          background: "var(--editor-bg-primary)",
          outline: "none",
          fontWeight: "500",
          color: "var(--editor-text-main)",
        }}
      >
        {weights.map((w) => (
          <option key={w.value} value={w.value}>
            {w.label}
          </option>
        ))}
      </select>
    </div>
  );
};

// ==================== SPACING INPUT ====================
const SpacingInput = ({
  label,
  value,
  values,
  onChange,
  type = "padding",
  device,
}) => {
  const [linked, setLinked] = useState(true);

  const isShorthand = value !== undefined;

  // Preserva "-" e "" como estão (estados intermediários de digitação de um
  // número negativo) em vez de forçar pra 0, senão o campo "trava" no meio
  // da digitação (mesmo problema que existia no NumberInput).
  const parsePart = (p) => {
    const stripped = p.replace("px", "");
    if (stripped === "" || stripped === "-") return stripped;
    const n = parseInt(stripped);
    return isNaN(n) ? 0 : n;
  };

  const parseShorthand = (val) => {
    if (!val) return [0, 0, 0, 0];
    const parts = val.split(" ");
    const nums = parts.map(parsePart);
    if (nums.length === 1) return [nums[0], nums[0], nums[0], nums[0]];
    if (nums.length === 2) return [nums[0], nums[1], nums[0], nums[1]];
    if (nums.length === 3) return [nums[0], nums[1], nums[2], nums[1]];
    return [nums[0], nums[1], nums[2], nums[3]];
  };

  const getVal = (dir) => {
    if (isShorthand) {
      const [t, r, b, l] = parseShorthand(value);
      if (dir === "Top") return t;
      if (dir === "Right") return r;
      if (dir === "Bottom") return b;
      if (dir === "Left") return l;
      return 0;
    }
    const v = values?.[`${type}${dir}`];
    if (!v) return "";
    return v.replace("px", "");
  };

  const handleValueChange = (dir, val) => {
    const numVal = val === "" ? "0px" : val + "px";
    if (isShorthand) {
      const current = parseShorthand(value);
      const dirIdx = ["Top", "Right", "Bottom", "Left"].indexOf(dir);
      if (linked) {
        onChange(`${val}px ${val}px ${val}px ${val}px`);
      } else {
        current[dirIdx] = parsePart(val);
        onChange(
          `${current[0]}px ${current[1]}px ${current[2]}px ${current[3]}px`,
        );
      }
    } else {
      if (linked) {
        onChange({
          [`${type}Top`]: numVal,
          [`${type}Right`]: numVal,
          [`${type}Bottom`]: numVal,
          [`${type}Left`]: numVal,
        });
      } else {
        onChange({ [`${type}${dir}`]: numVal });
      }
    }
  };

  const directions = [
    { key: "Top", label: "SUP", area: "top" },
    { key: "Left", label: "ESQ", area: "left" },
    { key: "Right", label: "DIR", area: "right" },
    { key: "Bottom", label: "INF", area: "bottom" },
  ];

  return (
    <div style={{ marginBottom: "16px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{ fontSize: "11px", fontWeight: "800", color: "var(--editor-text-secondary)" }}
          >
            {label}
          </span>
          <DeviceIndicator device={device} />
        </div>
        <button
          onClick={() => setLinked(!linked)}
          style={{
            padding: "4px 10px",
            borderRadius: "5px",
            border: "1px solid var(--editor-border)",
            background: linked ? "var(--primary-color)" : "var(--editor-bg-primary)",
            color: linked ? "white" : "#64748b",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "10px",
            fontWeight: "800",
            transition: "all 0.2s",
          }}
        >
          <Plus
            size={10}
            style={{
              transform: linked ? "rotate(45deg)" : "none",
              transition: "transform 0.2s",
            }}
          />{" "}
          {linked ? "VINCULADO" : "SOLTO"}
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateAreas: '" . top . " "left . right" " . bottom . "',
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "10px",
          width: "220px",
          margin: "0 auto",
          padding: "10px",
          background: "var(--editor-bg-secondary)",
          borderRadius: "5px",
          border: "1px solid var(--editor-border)",
        }}
      >
        {directions.map((d) => (
          <div
            key={d.key}
            style={{
              gridArea: d.area,
              background: "var(--editor-bg-primary)",
              padding: "8px 4px",
              borderRadius: "5px",
              border: "1px solid var(--editor-border)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              transition: "border-color 0.2s",
            }}
          >
            <NumberInput
              value={getVal(d.key)}
              onChange={(e) => handleValueChange(d.key, e.target.value)}
              style={{
                width: "100%",
                border: "none",
                textAlign: "center",
                fontSize: "14px",
                fontWeight: "900",
                outline: "none",
                background: "transparent",
                color: "var(--editor-text-main)",
              }}
              placeholder="0"
            />
            <div
              style={{
                fontSize: "8px",
                color: "var(--primary-color)",
                textAlign: "center",
                fontWeight: "900",
                marginTop: "2px",
              }}
            >
              {d.label}
            </div>
          </div>
        ))}
        <div
          style={{
            gridArea: "2/2/3/3",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: 0.2,
          }}
        >
          <div
            style={{
              width: "4px",
              height: "4px",
              borderRadius: "50%",
              background: "#64748b",
            }}
          />
        </div>
      </div>
    </div>
  );
};

const RadiusInput = ({
  label,
  values,
  onChange,
  type = "cardRounded",
  device,
}) => {
  const [linked, setLinked] = useState(true);

  const handleValueChange = (dir, val) => {
    const numVal = val === "" ? "" : val + "px";
    if (linked) {
      onChange({
        [`${type}TopLeft`]: numVal,
        [`${type}TopRight`]: numVal,
        [`${type}BottomRight`]: numVal,
        [`${type}BottomLeft`]: numVal,
      });
    } else {
      onChange({ [`${type}${dir}`]: numVal });
    }
  };

  const getVal = (dir) => {
    const v = values[`${type}${dir}`];
    if (!v) return "";
    return v.replace("px", "");
  };

  const directions = [
    { key: "TopLeft", label: "Esq. Sup" },
    { key: "TopRight", label: "Dir. Sup" },
    { key: "BottomRight", label: "Dir. Inf" },
    { key: "BottomLeft", label: "Esq. Inf" },
  ];

  return (
    <div style={{ marginBottom: "16px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "8px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <span
            style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}
          >
            {label}
          </span>
          <DeviceIndicator device={device} />
        </div>
      </div>
      <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "1px",
            flex: 1,
            background: "#e2e8f0",
            border: "1px solid #e2e8f0",
            borderRadius: "5px",
            overflow: "hidden",
          }}
        >
          {directions.map((d) => (
            <div key={d.key} style={{ background: "white", padding: "4px" }}>
              <NumberInput
                value={getVal(d.key)}
                onChange={(e) => handleValueChange(d.key, e.target.value)}
                style={{
                  width: "100%",
                  border: "none",
                  textAlign: "center",
                  fontSize: "12px",
                  padding: "4px 0",
                  outline: "none",
                }}
              />
              <div
                style={{
                  fontSize: "9px",
                  color: "var(--editor-text-secondary)",
                  textAlign: "center",
                  marginTop: "2px",
                }}
              >
                {d.label}
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={() => setLinked(!linked)}
          style={{
            padding: "8px",
            borderRadius: "5px",
            border: "none",
            background: linked ? "#eff6ff" : "#f1f5f9",
            color: linked ? "var(--primary-color)" : "var(--editor-text-secondary)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Plus
            style={{
              width: 14,
              height: 14,
              transform: linked ? "rotate(45deg)" : "none",
              transition: "transform 0.2s",
            }}
          />
        </button>
      </div>
    </div>
  );
};

// ==================== BORDER SIDES INPUT ====================
const BORDER_SIDE_DIRS = [
  { key: "top", label: "Sup" },
  { key: "right", label: "Dir" },
  { key: "bottom", label: "Inf" },
  { key: "left", label: "Esq" },
];

const BorderSidesInput = ({ label, value, onChange, device }) => {
  const activeSides = value
    ? value.split(",").filter(Boolean)
    : ["top", "right", "bottom", "left"];

  const toggleSide = (side) => {
    const next = activeSides.includes(side)
      ? activeSides.filter((s) => s !== side)
      : [...activeSides, side];
    onChange(next.join(","));
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          marginBottom: "8px",
        }}
      >
        <span
          style={{
            fontSize: "11px",
            fontWeight: "600",
            color: "var(--editor-text-secondary)",
          }}
        >
          {label}
        </span>
        <DeviceIndicator device={device} />
      </div>
      <div style={{ display: "flex", gap: "6px" }}>
        {BORDER_SIDE_DIRS.map((d) => {
          const isActive = activeSides.includes(d.key);
          return (
            <button
              key={d.key}
              type="button"
              onClick={() => toggleSide(d.key)}
              title={`Borda ${d.label.toLowerCase()}`}
              style={{
                flex: 1,
                padding: "8px 4px",
                fontSize: "11px",
                borderRadius: "5px",
                cursor: "pointer",
                fontWeight: "700",
                border: "1px solid var(--editor-border)",
                background: isActive ? "var(--primary-color)" : "var(--editor-bg-primary)",
                color: isActive ? "#ffffff" : "#64748b",
                transition: "all 0.2s",
              }}
            >
              {d.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ==================== ANCHOR INPUT ====================
const AnchorInput = ({ value, onChange }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
      <MousePointer2 size={14} color="var(--primary-color)" />
      <label style={{ fontSize: "11px", fontWeight: "800", color: "var(--primary-color)", textTransform: "uppercase" }}>
        Âncora da Seção (ID)
      </label>
    </div>
    <input
      type="text"
      value={value || ""}
      onChange={(e) =>
        onChange(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))
      }
      placeholder="ex: servicos, contato..."
      style={{
        width: "100%",
        padding: "10px 12px",
        fontSize: "13px",
        border: "1px solid var(--editor-border)",
        borderRadius: "5px",
        background: "var(--editor-bg-primary)",
        color: "var(--editor-text-main)",
        outline: "none",
        fontFamily: "monospace",
      }}
    />
    <p style={{ fontSize: "10px", color: "#64748b", marginTop: "2px" }}>
      Use este ID para criar links para esta seção (ex: #seu-id)
    </p>
  </div>
);

const CollapsibleSection = ({ title, children, defaultOpen = false }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const cleanTitle = title.replace(/[^\w\s\u00C0-\u00FF&/]/g, "").trim();

  return (
    <div style={{ borderBottom: "1px solid var(--editor-border)", background: "var(--editor-bg-primary)" }}>
      <div
        onClick={() => setIsOpen(!isOpen)}
        style={{
          padding: "12px 16px",
          background: "var(--editor-bg-secondary)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          cursor: "pointer",
          userSelect: "none",
          transition: "all 0.2s ease",
          borderLeft: isOpen
            ? "4px solid var(--primary-color)"
            : "4px solid transparent",
        }}
      >
        <span
          style={{
            fontSize: "11px",
            fontWeight: "800",
            color: isOpen ? "var(--primary-color)" : "var(--editor-text-secondary)",
          }}
        >
          {cleanTitle}
        </span>
        <div
          style={{
            transition: "transform 0.3s ease",
            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            display: "flex",
            alignItems: "center",
          }}
        >
          <ChevronDown
            size={14}
            color={isOpen ? "var(--primary-color)" : "#64748b"}
          />
        </div>
      </div>
      <div
        style={{
          maxHeight: isOpen ? "2000px" : "0",
          overflow: "hidden",
          transition: "max-height 0.4s cubic-bezier(0, 1, 0, 1)",
          background: "var(--editor-bg-primary)",
        }}
      >
        <div style={{ padding: "8px 0" }}>{children}</div>
      </div>
    </div>
  );
};

// ==================== CARD EDIT MODAL ====================
const CardEditModal = ({
  card,
  cardIndex,
  sectionId,
  mediaType,
  onClose,
  onUpdate,
  onIconPick,
  openMediaPicker,
  setShowMediaPicker,
  previewMode,
}) => {
  const [tab, setTab] = useState("content");
  const tabStyle = (active) => ({
    flex: 1,
    padding: "10px 6px",
    fontSize: "11px",
    fontWeight: "700",
    cursor: "pointer",
    border: "none",
    background: "transparent",
    borderBottom: active
      ? "2px solid var(--primary-color)"
      : "2px solid transparent",
    color: active ? "var(--primary-color)" : "#64748b",
    transition: "all 0.2s",
  });
  const subLabelStyle = {
    display: "block",
    fontSize: "11px",
    fontWeight: "800",
    color: "var(--primary-color)",
    marginBottom: "8px",
    textTransform: "uppercase",
  };
  const containerStyle = {
    marginBottom: "16px",
    background: "var(--editor-bg-secondary)",
    padding: "16px",
    borderRadius: "5px",
    border: "1px solid var(--editor-border)",
  };
  const IconComp = LucideIcons[card.icon || "Star"];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(15, 23, 42, 0.9)",
        backdropFilter: "blur(4px)",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "420px",
          maxHeight: "90vh",
          background: "var(--editor-bg-primary)",
          borderRadius: "5px",
          border: "1px solid var(--editor-border)",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "20px 24px",
            borderBottom: "1px solid var(--editor-border)",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px",
            }}
          >
            <div>
              <div
                style={{
                  fontSize: "16px",
                  fontWeight: "700",
                  color: "var(--editor-text-main)",
                }}
              >
                Editar Item {cardIndex + 1}
              </div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>
                {card.title || "Sem título"}
              </div>
            </div>
            <button
              onClick={onClose}
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "5px",
                border: "none",
                background: "var(--editor-bg-secondary)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#64748b",
              }}
            >
              <X size={18} />
            </button>
          </div>
          <div
            style={{
              display: "flex",
              gap: "4px",
              background: "var(--editor-bg-secondary)",
              padding: "4px",
              borderRadius: "5px",
              border: "1px solid var(--editor-border)",
            }}
          >
            <button
              style={{
                ...tabStyle(tab === "content"),
                background: tab === "content" ? "var(--editor-bg-primary)" : "transparent",
                borderRadius: "5px",
              }}
              onClick={() => setTab("content")}
            >
              Conteúdo
            </button>
            <button
              style={{
                ...tabStyle(tab === "style"),
                background: tab === "style" ? "var(--editor-bg-primary)" : "transparent",
                borderRadius: "5px",
              }}
              onClick={() => setTab("style")}
            >
              Estilo
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
          {tab === "content" && (
            <div
              style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            >
              {mediaType === "icon" && (
                <div style={containerStyle}>
                  <label style={subLabelStyle}>Ícone e Cor</label>
                  <div
                    style={{
                      display: "flex",
                      gap: "12px",
                      alignItems: "center",
                    }}
                  >
                    <button
                      onClick={onIconPick}
                      style={{
                        flex: 1,
                        padding: "16px",
                        background: "var(--editor-bg-primary)",
                        border: "1px solid var(--editor-border)",
                        borderRadius: "5px",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      {IconComp ? (
                        <IconComp
                          size={32}
                          color={card.iconColor || "var(--primary-color)"}
                        />
                      ) : (
                        <span style={{ fontSize: "24px" }}>⭐</span>
                      )}
                      <span
                        style={{
                          fontSize: "10px",
                          color: "var(--primary-color)",
                          fontWeight: "800",
                        }}
                      >
                        ALTERAR
                      </span>
                    </button>
                    <input
                      type="color"
                      value={card.iconColor || "var(--primary-color)"}
                      onChange={(e) => onUpdate("iconColor", e.target.value)}
                      style={{
                        width: "60px",
                        height: "80px",
                        padding: "4px",
                        background: "var(--editor-bg-primary)",
                        border: "1px solid var(--editor-border)",
                        borderRadius: "5px",
                        cursor: "pointer",
                      }}
                    />
                  </div>
                </div>
              )}

              {mediaType === "image" && (
                <div style={containerStyle}>
                  <label style={subLabelStyle}>Imagem</label>
                  {card.imageUrl && (
                    <div
                      style={{
                        position: "relative",
                        width: "100%",
                        height: "120px",
                        borderRadius: "5px",
                        overflow: "hidden",
                        marginBottom: "12px",
                        border: "1px solid var(--editor-border)",
                      }}
                    >
                      <img
                        src={normalizeImageUrl(card.imageUrl)}
                        alt=""
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onUpdate("imageUrl", "");
                        }}
                        style={{
                          position: "absolute",
                          top: "8px",
                          right: "8px",
                          background: "#ef4444",
                          color: "white",
                          border: "none",
                          borderRadius: "50%",
                          width: "28px",
                          height: "28px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
                          transition: "background 0.2s, transform 0.1s",
                          zIndex: 10,
                        }}
                        title="Remover imagem"
                        onMouseEnter={(e) => e.currentTarget.style.background = "#dc2626"}
                        onMouseLeave={(e) => e.currentTarget.style.background = "#ef4444"}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                  <button
                    onClick={() =>
                      openMediaPicker((url) => {
                        onUpdate("imageUrl", url);
                        setShowMediaPicker(false);
                      })
                    }
                    style={{
                      width: "100%",
                      padding: "12px",
                      fontSize: "13px",
                      background: "var(--primary-color)",
                      color: "white",
                      border: "none",
                      borderRadius: "5px",
                      cursor: "pointer",
                      fontWeight: "700",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                    }}
                  >
                    <LucideImage size={18} />{" "}
                    {card.imageUrl ? "Alterar Imagem" : "Escolher Imagem"}
                  </button>
                </div>
              )}

              <div style={containerStyle}>
                <label style={subLabelStyle}>Texto</label>
                <input
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    fontSize: "14px",
                    border: "1px solid var(--editor-border)",
                    borderRadius: "5px",
                    background: "var(--editor-bg-primary)",
                    color: "var(--editor-text-main)",
                    outline: "none",
                    marginBottom: "12px",
                  }}
                  placeholder="Título do item"
                  value={card.title || ""}
                  onChange={(e) => onUpdate("title", e.target.value)}
                />
                <textarea
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    fontSize: "13px",
                    border: "1px solid var(--editor-border)",
                    borderRadius: "5px",
                    background: "var(--editor-bg-primary)",
                    color: "var(--editor-text-main)",
                    outline: "none",
                    minHeight: "100px",
                    resize: "vertical",
                  }}
                  placeholder="Descrição detalhada..."
                  value={card.description || ""}
                  onChange={(e) => onUpdate("description", e.target.value)}
                />
              </div>

              <div style={containerStyle}>
                <label style={subLabelStyle}>Botão de Ação</label>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <input
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      fontSize: "13px",
                      border: "1px solid var(--editor-border)",
                      borderRadius: "5px",
                      background: "var(--editor-bg-primary)",
                      color: "var(--editor-text-main)",
                      outline: "none",
                    }}
                    placeholder="Texto do botão (ex: Saiba Mais)"
                    value={card.buttonText || ""}
                    onChange={(e) => onUpdate("buttonText", e.target.value)}
                  />
                  <input
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      fontSize: "13px",
                      border: "1px solid var(--editor-border)",
                      borderRadius: "5px",
                      background: "var(--editor-bg-primary)",
                      color: "var(--editor-text-main)",
                      outline: "none",
                    }}
                    placeholder="Link (ex: #contato ou URL)"
                    value={card.buttonLink || ""}
                    onChange={(e) => onUpdate("buttonLink", e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {tab === "style" && (
            <div
              style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            >
              <div style={containerStyle}>
                <label style={subLabelStyle}>Cores do Card</label>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <ColorInput
                    presets={projectColors}
                    label="Fundo do Card"
                    value={card.bgColor || ""}
                    onChange={(v) => onUpdate("bgColor", v)}
                    device={previewMode}
                  />
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "10px",
                    }}
                  >
                    <ColorInput
                      presets={projectColors}
                      label="Título"
                      value={card.titleColor || ""}
                      onChange={(v) => onUpdate("titleColor", v)}
                      device={previewMode}
                    />
                    <ColorInput
                      presets={projectColors}
                      label="Descrição"
                      value={card.descColor || ""}
                      onChange={(v) => onUpdate("descColor", v)}
                      device={previewMode}
                    />
                  </div>
                </div>
              </div>

              <div style={containerStyle}>
                <label style={subLabelStyle}>Tipografia</label>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: "10px",
                        color: "var(--primary-color)",
                        fontWeight: "800",
                        display: "block",
                        marginBottom: "8px",
                      }}
                    >
                      TÍTULO
                    </span>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                        marginBottom: "10px",
                      }}
                    >
                      <FontFamilyInput
                        label="Fonte"
                        value={card.titleFont || ""}
                        onChange={(v) => onUpdate("titleFont", v)}
                      />
                      <FontWeightInput
                        label="Peso"
                        value={card.titleWeight || ""}
                        onChange={(v) => onUpdate("titleWeight", v)}
                      />
                    </div>
                    <FontSizeInput
                      label="Tamanho"
                      value={card.titleSize || "20px"}
                      onChange={(v) => onUpdate("titleSize", v)}
                      min={12}
                      max={60}
                      device={previewMode}
                    />
                  </div>
                  <div
                    style={{
                      borderTop: "1px solid var(--editor-border)",
                      paddingTop: "16px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "10px",
                        color: "var(--primary-color)",
                        fontWeight: "800",
                        display: "block",
                        marginBottom: "8px",
                      }}
                    >
                      DESCRIÇÃO
                    </span>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                        marginBottom: "10px",
                      }}
                    >
                      <FontFamilyInput
                        label="Fonte"
                        value={card.descFont || ""}
                        onChange={(v) => onUpdate("descFont", v)}
                      />
                      <FontWeightInput
                        label="Peso"
                        value={card.descWeight || ""}
                        onChange={(v) => onUpdate("descWeight", v)}
                      />
                    </div>
                    <FontSizeInput
                      label="Tamanho"
                      value={card.descSize || "14px"}
                      onChange={(v) => onUpdate("descSize", v)}
                      min={10}
                      max={40}
                      device={previewMode}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div
          style={{
            padding: "20px 24px",
            borderTop: "1px solid var(--editor-border)",
            display: "flex",
            justifyContent: "flex-end",
            background: "var(--editor-bg-secondary)",
          }}
        >
          <button
            onClick={onClose}
            style={{
              padding: "10px 24px",
              background: "var(--primary-color)",
              color: "white",
              border: "none",
              borderRadius: "5px",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: "700",
            }}
          >
            FECHAR
          </button>
        </div>
      </div>
    </div>
  );
};

// ==================== SECTION STYLE MODAL ====================
const SectionStyleModal = ({
  s,
  onClose,
  updateSectionStyle,
  updateGradientColor,
  openMediaPicker,
  setShowMediaPicker,
  ColorInput,
  FontSizeInput,
  SpacingInput,
  LayoutSettings,
  Toggle,
  previewMode,
  getResponsiveValue,
}) => {
  const [tab, setTab] = useState("background");
  const tabStyle = (active) => ({
    flex: 1,
    padding: "10px 4px",
    fontSize: "11px",
    fontWeight: "700",
    cursor: "pointer",
    border: "none",
    background: "transparent",
    borderBottom: active
      ? "2px solid var(--primary-color)"
      : "2px solid transparent",
    color: active ? "var(--primary-color)" : "#64748b",
    transition: "all 0.2s",
  });
  const blockStyle = {
    marginBottom: "16px",
    padding: "16px",
    background: "var(--editor-bg-secondary)",
    borderRadius: "5px",
    border: "1px solid var(--editor-border)",
  };
  const blockLabel = {
    fontSize: "11px",
    fontWeight: "600",
    color: "var(--editor-text-secondary)",
    marginBottom: "12px",
    display: "block",
  };
  const inputStyle = {
    width: "100%",
    padding: "10px 12px",
    border: "1px solid var(--editor-border)",
    borderRadius: "5px",
    fontSize: "13px",
    outline: "none",
    background: "var(--editor-bg-primary)",
    color: "var(--editor-text-main)",
    boxSizing: "border-box",
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(15, 23, 42, 0.9)",
        backdropFilter: "blur(4px)",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "420px",
          maxHeight: "90vh",
          background: "var(--editor-bg-primary)",
          borderRadius: "5px",
          border: "1px solid var(--editor-border)",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "20px 24px",
            borderBottom: "1px solid var(--editor-border)",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "5px",
                  background: "var(--editor-bg-secondary)",
                  border: "1px solid var(--editor-border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "20px",
                }}
              ></div>
              <div>
                <div
                  style={{
                    fontSize: "16px",
                    fontWeight: "700",
                    color: "var(--editor-text-main)",
                  }}
                >
                  Estilo
                </div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>
                  Aparência, layout e responsividade
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "5px",
                border: "none",
                background: "var(--editor-bg-secondary)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#64748b",
              }}
            >
              <X size={18} />
            </button>
          </div>
          <div
            style={{
              display: "flex",
              gap: "4px",
              background: "var(--editor-bg-secondary)",
              padding: "4px",
              borderRadius: "5px",
              border: "1px solid var(--editor-border)",
            }}
          >
            <button
              style={{
                ...tabStyle(tab === "background"),
                background: tab === "background" ? "var(--editor-bg-primary)" : "transparent",
                borderRadius: "5px",
              }}
              onClick={() => setTab("background")}
            >
              Fundo
            </button>
            <button
              style={{
                ...tabStyle(tab === "layout"),
                background: tab === "layout" ? "var(--editor-bg-primary)" : "transparent",
                borderRadius: "5px",
              }}
              onClick={() => setTab("layout")}
            >
              Layout
            </button>
            <button
              style={{
                ...tabStyle(tab === "spacing"),
                background: tab === "spacing" ? "var(--editor-bg-primary)" : "transparent",
                borderRadius: "5px",
              }}
              onClick={() => setTab("spacing")}
            >
              Espaço
            </button>
            <button
              style={{
                ...tabStyle(tab === "responsividade"),
                background:
                  tab === "responsividade" ? "var(--editor-bg-primary)" : "transparent",
                borderRadius: "5px",
              }}
              onClick={() => setTab("responsividade")}
            >
              Resp.
            </button>
          </div>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
          {tab === "responsividade" && (
            <div>
              <div style={blockStyle}>
                <span style={blockLabel}>📱 Visibilidade</span>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <Toggle
                    label="Ocultar no Mobile"
                    checked={s.style?.hideOnMobile || false}
                    onChange={(v) =>
                      updateSectionStyle(s.id, "hideOnMobile", v)
                    }
                  />
                  <Toggle
                    label="Ocultar no Desktop"
                    checked={s.style?.hideOnDesktop || false}
                    onChange={(v) =>
                      updateSectionStyle(s.id, "hideOnDesktop", v)
                    }
                  />
                </div>
              </div>
            </div>
          )}
          {tab === "background" && (
            <div>
              <div style={blockStyle}>
                <span style={blockLabel}> Tipo de Fundo</span>
                <div
                  style={{
                    display: "flex",
                    gap: "8px",
                    marginBottom: "16px",
                    background: "var(--editor-bg-primary)",
                    padding: "4px",
                    borderRadius: "5px",
                  }}
                >
                  {["solid", "gradient", "image"].map((type) => {
                    const currentType =
                      getResponsiveValue(s.style, "backgroundType") || "solid";
                    const isActive = currentType === type;
                    return (
                      <button
                        key={type}
                        onClick={() =>
                          updateSectionStyle(s.id, "backgroundType", type)
                        }
                        style={{
                          flex: 1,
                          padding: "8px 4px",
                          fontSize: "11px",
                          borderRadius: "5px",
                          cursor: "pointer",
                          fontWeight: "700",
                          border: "none",
                          background: isActive
                            ? "var(--primary-color)"
                            : "transparent",
                          color: isActive ? "#fff" : "#64748b",
                        }}
                      >
                        {type === "solid"
                          ? "Sólido"
                          : type === "gradient"
                            ? "Gradiente"
                            : "Imagem"}
                      </button>
                    );
                  })}
                </div>
                {(getResponsiveValue(s.style, "backgroundType") === "solid" ||
                  !getResponsiveValue(s.style, "backgroundType")) && (
                  <ColorInput
                    presets={projectColors}
                    label="Cor de Fundo"
                    value={getResponsiveValue(s.style, "backgroundColor")}
                    onChange={(v) =>
                      updateSectionStyle(s.id, "backgroundColor", v)
                    }
                    device={previewMode}
                  />
                )}
                {getResponsiveValue(s.style, "backgroundType") ===
                  "gradient" && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    <div style={{ display: "flex", gap: "12px" }}>
                      <div style={{ flex: 1 }}>
                        <ColorInput
                          presets={projectColors}
                          label="Cor 1"
                          value={
                            getResponsiveValue(s.style, "gradientColors")?.[0]
                          }
                          onChange={(v) => updateGradientColor(s.id, 0, v)}
                          device={previewMode}
                        />
                      </div>
                      <div style={{ flex: 1 }}>
                        <ColorInput
                          presets={projectColors}
                          label="Cor 2"
                          value={
                            getResponsiveValue(s.style, "gradientColors")?.[1]
                          }
                          onChange={(v) => updateGradientColor(s.id, 1, v)}
                          device={previewMode}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        style={{
                          fontSize: "11px",
                          fontWeight: "600",
                          color: "var(--editor-text-secondary)",
                          display: "block",
                          marginBottom: "8px",
                        }}
                      >
                        Direção (Ângulo)
                      </label>
                      <div
                        style={{
                          display: "flex",
                          gap: "12px",
                          alignItems: "center",
                        }}
                      >
                        <input
                          type="range"
                          min="0"
                          max="360"
                          step="1"
                          value={
                            parseInt(
                              getResponsiveValue(s.style, "gradientDirection"),
                            ) || 135
                          }
                          onChange={(e) =>
                            updateSectionStyle(
                              s.id,
                              "gradientDirection",
                              e.target.value + "deg",
                            )
                          }
                          style={{
                            flex: 1,
                            accentColor: "var(--primary-color)",
                          }}
                        />
                        <div style={{ position: "relative", width: "80px" }}>
                          <NumberInput
                            value={
                              parseInt(
                                getResponsiveValue(
                                  s.style,
                                  "gradientDirection",
                                ),
                              ) || 135
                            }
                            onChange={(e) =>
                              updateSectionStyle(
                                s.id,
                                "gradientDirection",
                                e.target.value + "deg",
                              )
                            }
                            style={{
                              ...inputStyle,
                              paddingRight: "22px",
                              textAlign: "right",
                            }}
                          />
                          <span
                            style={{
                              position: "absolute",
                              right: "10px",
                              top: "50%",
                              transform: "translateY(-50%)",
                              fontSize: "12px",
                              color: "#64748b",
                            }}
                          >
                            °
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        borderTop: "1px solid var(--editor-border)",
                        paddingTop: "12px",
                        marginTop: "4px",
                      }}
                    >
                      <Toggle
                        label="Gradiente Animado "
                        checked={
                          getResponsiveValue(s.style, "animateGradient") ||
                          false
                        }
                        onChange={(v) =>
                          updateSectionStyle(s.id, "animateGradient", v)
                        }
                      />
                    </div>
                  </div>
                )}
                {getResponsiveValue(s.style, "backgroundType") === "image" && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    {getResponsiveValue(s.style, "backgroundImage") && (
                      <div
                        style={{
                          position: "relative",
                          height: "100px",
                          borderRadius: "5px",
                          overflow: "hidden",
                          border: "1px solid var(--editor-border)",
                        }}
                      >
                        <img
                          src={normalizeImageUrl(
                            getResponsiveValue(s.style, "backgroundImage"),
                          )}
                          alt="bg"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                        <button
                          onClick={() =>
                            updateSectionStyle(s.id, "backgroundImage", "")
                          }
                          style={{
                            position: "absolute",
                            top: "6px",
                            right: "6px",
                            background: "#ef4444",
                            color: "white",
                            border: "none",
                            borderRadius: "5px",
                            width: "24px",
                            height: "24px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    )}
                    <button
                      onClick={() =>
                        openMediaPicker((url) => {
                          updateSectionStyle(s.id, "backgroundImage", url);
                          setShowMediaPicker(false);
                        })
                      }
                      style={{
                        width: "100%",
                        padding: "12px",
                        fontSize: "13px",
                        background: "var(--primary-color)",
                        color: "white",
                        border: "none",
                        borderRadius: "5px",
                        cursor: "pointer",
                        fontWeight: "700",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                      }}
                    >
                      <LucideImage size={18} />{" "}
                      {getResponsiveValue(s.style, "backgroundImage")
                        ? "Trocar Imagem"
                        : "Selecionar Imagem"}
                    </button>
                    <div
                      style={{
                        borderTop: "1px solid var(--editor-border)",
                        paddingTop: "12px",
                        marginTop: "4px",
                      }}
                    >
                      <Toggle
                        label="Efeito Parallax"
                        checked={
                          getResponsiveValue(
                            s.style,
                            "backgroundAttachment",
                          ) === "fixed"
                        }
                        onChange={(v) =>
                          updateSectionStyle(
                            s.id,
                            "backgroundAttachment",
                            v ? "fixed" : "scroll",
                          )
                        }
                      />
                    </div>
                    <ColorInput
                      presets={projectColors}
                      label="Sobreposição (Overlay)"
                      value={
                        getResponsiveValue(s.style, "overlayColor") || "#000000"
                      }
                      onChange={(v) =>
                        updateSectionStyle(s.id, "overlayColor", v)
                      }
                      device={previewMode}
                    />
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: "8px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: "700",
                            color: "var(--editor-text-secondary)",
                          }}
                        >
                          Opacidade
                        </span>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: "600",
                            color: "var(--editor-text-secondary)",
                          }}
                        >
                          {Math.round(
                            (getResponsiveValue(s.style, "overlayOpacity") ||
                              0) * 100,
                          )}
                          %
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={
                          getResponsiveValue(s.style, "overlayOpacity") || 0
                        }
                        onChange={(e) =>
                          updateSectionStyle(
                            s.id,
                            "overlayOpacity",
                            parseFloat(e.target.value),
                          )
                        }
                        style={{
                          width: "100%",
                          cursor: "pointer",
                          accentColor: "var(--primary-color)",
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          {tab === "layout" && (
            <div>
              <div style={blockStyle}>
                <span style={blockLabel}>📐 Configurações de Largura</span>
                <LayoutSettings
                  style={s.style}
                  onChange={(updates) =>
                    Object.entries(updates).forEach(([k, v]) =>
                      updateSectionStyle(s.id, k, v),
                    )
                  }
                />
              </div>
            </div>
          )}
          {tab === "spacing" && (
            <div>
              <div style={blockStyle}>
                <span style={blockLabel}>↕️ Margens e Espaçamento</span>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                  }}
                >
                  <SpacingInput
                    label="Margem (Externa)"
                    type="margin"
                    values={
                      previewMode === "mobile"
                        ? s.style?.mobile || {}
                        : s.style || {}
                    }
                    onChange={(updates) =>
                      Object.entries(updates).forEach(([k, v]) =>
                        updateSectionStyle(s.id, k, v),
                      )
                    }
                    device={previewMode}
                  />
                  <div
                    style={{
                      borderTop: "1px solid var(--editor-border)",
                      paddingTop: "16px",
                    }}
                  >
                    <SpacingInput
                      label="Padding (Interno)"
                      type="padding"
                      values={
                        previewMode === "mobile"
                          ? s.style?.mobile || {}
                          : s.style || {}
                      }
                      onChange={(updates) =>
                        Object.entries(updates).forEach(([k, v]) =>
                          updateSectionStyle(s.id, k, v),
                        )
                      }
                      device={previewMode}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        <div
          style={{
            padding: "20px 24px",
            borderTop: "1px solid var(--editor-border)",
            display: "flex",
            justifyContent: "flex-end",
            background: "var(--editor-bg-secondary)",
          }}
        >
          <button
            onClick={onClose}
            style={{
              padding: "10px 24px",
              background: "var(--primary-color)",
              color: "white",
              border: "none",
              borderRadius: "5px",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: "700",
            }}
          >
            FECHAR
          </button>
        </div>
      </div>
    </div>
  );
};

// ==================== LAYOUT SETTINGS ====================
const LayoutSettings = ({ style, onChange }) => {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div>
        <label
          style={{
            fontSize: "11px",
            fontWeight: "600",
            color: "var(--editor-text-secondary)",
            marginBottom: "8px",
            display: "block",
          }}
        >
          Largura da Seção
        </label>
        <div
          style={{
            display: "flex",
            gap: "8px",
            background: "var(--editor-bg-primary)",
            padding: "4px",
            borderRadius: "5px",
          }}
        >
          <button
            onClick={() => onChange({ layout: "boxed" })}
            style={{
              flex: 1,
              padding: "8px",
              fontSize: "12px",
              borderRadius: "5px",
              cursor: "pointer",
              fontWeight: "700",
              border: "none",
              background:
                (style?.layout || "boxed") === "boxed"
                  ? "var(--primary-color)"
                  : "transparent",
              color:
                (style?.layout || "boxed") === "boxed" ? "#fff" : "#64748b",
            }}
          >
            Boxed
          </button>
          <button
            onClick={() => onChange({ layout: "full" })}
            style={{
              flex: 1,
              padding: "8px",
              fontSize: "12px",
              borderRadius: "5px",
              cursor: "pointer",
              fontWeight: "700",
              border: "none",
              background:
                style?.layout === "full"
                  ? "var(--primary-color)"
                  : "transparent",
              color: style?.layout === "full" ? "#fff" : "#64748b",
            }}
          >
            Total
          </button>
        </div>
      </div>

      {(style?.layout || "boxed") === "boxed" && (
        <div>
          <label
            style={{
              fontSize: "11px",
              fontWeight: "600",
              color: "var(--editor-text-secondary)",
              display: "block",
              marginBottom: "8px",
            }}
          >
            Largura Máxima (px)
          </label>
          <NumberInput
            value={style?.maxWidth || 1200}
            onChange={(e) =>
              onChange({ maxWidth: parseInt(e.target.value) || 1200 })
            }
            style={{
              width: "100%",
              padding: "10px 12px",
              fontSize: "14px",
              border: "1px solid var(--editor-border)",
              borderRadius: "5px",
              background: "var(--editor-bg-primary)",
              color: "var(--editor-text-main)",
              outline: "none",
            }}
          />
        </div>
      )}
    </div>
  );
};

// Experimental toggle for Bubble.io style UI
const USE_FLOATING_EDITOR = true;

// Style-key suffixes editable in the "Tipografia e Cores" panel (el.type === "text"),
// shared by every Mini Título/Título/Descrição across section types — this is what
// "copiar propriedades" / "colar propriedades" (right-click no elemento) operates on.
const TEXT_ELEMENT_STYLE_SUFFIXES = ["Color", "Font", "Weight", "Size", "Align"];
// Mini Título has its own extra "Estilo da Tarja" (badge) controls on top of the shared set.
const MINI_TITLE_EXTRA_SUFFIXES = ["Bg", "BgOpacity", "Padding"];

// Maps canvas data-type attribute to tree element descriptor
const getElementFromDataType = (dataType, section) => {
    // store_virtual dropped Título/Descrição as separate elements (edited via plain
    // fields in the section panel now, and "Card do Produto" is the only tree item) —
    // so clicking that heading text in the canvas shouldn't open the old text editor.
    if (section.type === 'store_virtual' && (dataType === 'title' || dataType === 'description')) {
        return null;
    }
    if (dataType === 'mini-title') {
        if (section.data.miniTitle === undefined && section.type !== 'header') return null;
        return { type: 'text', key: 'miniTitle', label: 'Mini Título' };
    }
    if (dataType === 'title') {
        if (section.data.title === undefined && section.type !== 'header') return null;
        return { type: 'text', key: 'title', label: 'Título' };
    }
    if (dataType === 'description') {
        if (section.data.description !== undefined) return { type: 'text', key: 'description', label: 'Descrição' };
        if (section.data.subtitle !== undefined) return { type: 'text', key: 'subtitle', label: 'Descrição' };
        if (section.type === 'header') return { type: 'text', key: 'description', label: 'Descrição' };
        return null;
    }
    if (dataType === 'button') {
        if (section.data.ctaText === undefined && section.type !== 'header') return null;
        return { type: 'button', key: 'ctaText', label: 'Botão Principal' };
    }
    if (dataType === 'button2') {
        if (section.data.cta2Text === undefined && section.type !== 'header') return null;
        return { type: 'button', key: 'cta2Text', label: 'Botão CTA 02' };
    }
    if (dataType === 'navbtn1') {
        return { type: 'button', key: 'navBtn1Text', label: 'Botão CTA 1' };
    }
    if (dataType === 'navbtn2') {
        return { type: 'button', key: 'navBtn2Text', label: 'Botão CTA 2' };
    }
    if (dataType === 'navbar-menu' || dataType === 'navbar-hamburger') {
        return { type: 'nav', key: 'menuId', label: 'Menu' };
    }
    if (dataType === 'navbar-logo') {
        return { type: 'media', key: 'logoUrl', label: 'Logotipo' };
    }
    if (dataType === 'image') {
        if ((section.data.imageUrl !== undefined || section.type === 'contact_form') && section.type !== 'faq') {
            return { type: 'media', key: 'imageUrl', label: 'Imagem' };
        }
        return null;
    }
    if (dataType === 'form-select') {
        return { type: 'form', key: 'formId', label: 'Formulário' };
    }
    if (dataType === 'hero-item' || dataType === 'hero-items') {
        return { type: 'list', key: 'heroItems', label: `Itens (${(section.data.heroItems || []).length})` };
    }
    if (dataType === 'card-item') {
        if (section.data.cards) {
            const label = section.type === 'divided_services'
                ? `Destaques (${section.data.cards.length})`
                : `Serviços (${section.data.cards.length})`;
            return { type: 'list', key: 'cards', label };
        }
        if (section.data.testimonials) {
            return { type: 'list', key: 'testimonials', label: `Depoimentos (${section.data.testimonials.length})` };
        }
        return null;
    }
    if (dataType === 'gallery-item') {
        if (section.data.images) {
            return { type: 'list', key: 'images', label: `Imagens (${section.data.images.length})` };
        }
        return null;
    }
    if (dataType === 'blog-post') {
        if (section.data.posts !== undefined) {
            return { type: 'list', key: 'posts', label: 'Artigos' };
        }
        return null;
    }
    if (dataType === 'faq-item') {
        if (section.data.items) {
            return { type: 'list', key: 'items', label: `Perguntas (${section.data.items.length})` };
        }
        return null;
    }
    if (dataType === 'rich-content') {
        if (section.data.content !== undefined) {
            return { type: 'richtext', key: 'content', label: 'Texto' };
        }
        return null;
    }
    if (dataType === 'footer-logo') {
        return { type: 'footer-col', key: 'fc-logo', label: 'Logotipo', colIndex: 0, colField: 'logoUrl' };
    }
    if (dataType === 'footer-about') {
        return { type: 'footer-col', key: 'fc-about', label: 'Sobre', colIndex: 0, colField: 'description' };
    }
    if (dataType === 'footer-socials') {
        return { type: 'footer-col', key: 'fc-socials', label: 'Redes Sociais', colIndex: 0, colField: 'socials' };
    }
    if (dataType?.startsWith('footer-col-')) {
        const colIndex = parseInt(dataType.replace('footer-col-', ''), 10);
        if (!isNaN(colIndex) && colIndex >= 1) {
            return { type: 'footer-col', key: `fc-col${colIndex}`, label: `Coluna 0${colIndex}`, colIndex, colField: 'items' };
        }
    }
    return null;
};

const hexToRgba = (hex, opacityPercent) => {
  if (!hex) return "rgba(255, 255, 255, 1)";
  let c = hex.replace("#", "");
  if (c.length === 3) {
    c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  }
  if (c.length !== 6) return "rgba(255, 255, 255, 1)";
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  const a = (opacityPercent !== undefined ? opacityPercent : 100) / 100;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

// ==================== MAIN SECTION BUILDER ====================
const sectionLabelStyle = {
  display: "block",
  fontSize: "11px",
  fontWeight: "800",
  color: "var(--primary-color)",
  marginBottom: "12px",
  textTransform: "uppercase",
};

const SectionBuilder = () => {
  const { projectId, pageId } = useParams();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [page, setPage] = useState(null);
  const [projectPages, setProjectPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishProgress, setPublishProgress] = useState(0);
  const [publishLabel, setPublishLabel] = useState("Publicando...");
  const [hasChanges, setHasChanges] = useState(false);
  const [isConfigured, setIsConfigured] = useState(true);
  const [publishedDomain, setPublishedDomain] = useState(null);
  const [projectLegalContent, setProjectLegalContent] = useState({ privacyPolicyContent: '', termsOfUseContent: '', legalLinkColor: '' });
  const isLocalDev = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const [templateType, setTemplateType] = useState(null); // 'header' | 'footer' | 'popup' | 'single_post' | 'single_product'
  const [popupWidth, setPopupWidth] = useState(600);
  const [popupHeight, setPopupHeight] = useState(400);
  const [popupBgColor, setPopupBgColor] = useState("#ffffff");
  const [popupBgOpacity, setPopupBgOpacity] = useState(100);
  const [menus, setMenus] = useState([]);
  const [allTemplates, setAllTemplates] = useState([]);
  const [forms, setForms] = useState([]);

  const [categories, setCategories] = useState([]);
  const [selectedBancos, setSelectedBancos] = useState([]);
  const [allPosts, setAllPosts] = useState([]);
  const [sections, setSections] = useState([]);
  const [mediaMetadata, setMediaMetadata] = useState({});
  const [selectedSectionId, setSelectedSectionId] = useState(null);
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [mediaCallback, setMediaCallback] = useState(null);

  // Icon Picker state
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [iconPickingTarget, setIconPickingTarget] = useState(null); // { sectionId, cardIndex }
  const [activeEditTab, setActiveEditTab] = useState("content"); // content | style
  const [editingCard, setEditingCard] = useState(null);
  const [cardEditTab, setCardEditTab] = useState("content"); // content | style | cta
  const [editingFooterItem, setEditingFooterItem] = useState(null); // { sectionId, colIndex, itemIndex }
  const [editingFooterSocial, setEditingFooterSocial] = useState(null); // { sectionId, colIndex, socialIndex }
  const [showStyleModal, setShowStyleModal] = useState(false);
  const [showSectionStyleModal, setShowSectionStyleModal] = useState(false);
  const [activeSidebarTab, setActiveSidebarTab] = useState("sections"); // sections | page
  const [userActiveModules, setUserActiveModules] = useState([]);

  const [pageTitle, setPageTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [seoKeywords, setSeoKeywords] = useState("");
  const [seoCanonicalUrl, setSeoCanonicalUrl] = useState("");
  const [seoSlug, setSeoSlug] = useState("");
  const [seoRobotsIndex, setSeoRobotsIndex] = useState(true);
  const [seoRobotsFollow, setSeoRobotsFollow] = useState(true);
  const [seoInSitemap, setSeoInSitemap] = useState(true);
  const [seoCustomCode, setSeoCustomCode] = useState("");
  const [seoBodyCode, setSeoBodyCode] = useState("");
  const [seoOgTitle, setSeoOgTitle] = useState("");
  const [seoOgDescription, setSeoOgDescription] = useState("");
  const [seoOgImage, setSeoOgImage] = useState("");
  const [pageBgColor, setPageBgColor] = useState("");
  const [seoActiveTab, setSeoActiveTab] = useState("basico");
  const [brandColor, setBrandColor] = useState("#1b98e0");
  const [projectColors, setProjectColors] = useState([
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
  ]);
  const [primaryFont, setPrimaryFont] = useState("Roboto");
  const [secondaryFont, setSecondaryFont] = useState("Roboto");

  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [showNoProductsWarning, setShowNoProductsWarning] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [previewMode, setPreviewMode] = useState("desktop"); // desktop | mobile
  const isInitialLoad = useRef(true);
  const previewContainerRef = useRef(null);
  const lastSavedData = useRef({ sections: "", pageTitle: "", brandColor: "" });

  // Floating Editor & Layer Tree States
  const [floatingEditorPos, setFloatingEditorPos] = useState({
    x: 380,
    y: 150,
  });
  const [isDraggingFloating, setIsDraggingFloating] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [floatingEditorWidth, setFloatingEditorWidth] = useState(400);
  const [isResizingFloating, setIsResizingFloating] = useState(false);
  const floatingResizeStartX = useRef(0);
  const floatingResizeStartW = useRef(0);
  const [layerSearch, setLayerSearch] = useState("");
  const [expandedSections, setExpandedSections] = useState({});
  const [sidebarWidth, setSidebarWidth] = useState(280);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const [selectedElement, setSelectedElement] = useState(null); // { type, key, label }
  const [isFloatingPinned, setIsFloatingPinned] = useState(false);
  const [notification, setNotification] = useState(null);
  const [elementContextMenu, setElementContextMenu] = useState(null); // { x, y, sectionId, el }
  const [copiedElementProps, setCopiedElementProps] = useState(null); // { elKey, values: {styleKey: value} }
  const [sectionContextMenu, setSectionContextMenu] = useState(null); // { x, y, sectionId }
  const [globalSections, setGlobalSections] = useState([]); // Seções Globais salvas do projeto
  const [saveGlobalSectionModal, setSaveGlobalSectionModal] = useState(null); // { sectionId, name }
  const [savingGlobalSection, setSavingGlobalSection] = useState(false);

  // Closes the right-click "copiar/colar propriedades" menu on an outside click,
  // scroll, or Escape — same idea as the ColorInput popup's outside-click handling.
  useEffect(() => {
    if (!elementContextMenu) return;
    const close = (e) => {
      if (e.type === "keydown" && e.key !== "Escape") return;
      if (e.type === "pointerdown" && e.target.closest("[data-element-context-menu]")) return;
      setElementContextMenu(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    document.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
      document.removeEventListener("scroll", close, true);
    };
  }, [elementContextMenu]);

  // Mesmo comportamento de fechar-ao-clicar-fora, para o menu de contexto da seção
  // (Salvar como Seção Global / Clonar / Excluir).
  useEffect(() => {
    if (!sectionContextMenu) return;
    const close = (e) => {
      if (e.type === "keydown" && e.key !== "Escape") return;
      if (e.type === "pointerdown" && e.target.closest("[data-section-context-menu]")) return;
      setSectionContextMenu(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    document.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
      document.removeEventListener("scroll", close, true);
    };
  }, [sectionContextMenu]);

  const showNotification = (message, type = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const selectedSection = sections.find((s) => s.id === selectedSectionId);

  // Dragging Logic for Floating Editor
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDraggingFloating) return;
      setFloatingEditorPos({
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y,
      });
    };
    const handleMouseUp = () => setIsDraggingFloating(false);

    if (isDraggingFloating) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDraggingFloating, dragOffset]);

  // Sidebar Resizing Logic
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizingSidebar) return;
      // The sidebar starts after the 56px nav bar
      const newWidth = e.clientX - 56;
      // Constraint between 200px and 600px
      if (newWidth >= 200 && newWidth <= 600) {
        setSidebarWidth(newWidth);
      }
    };
    const handleMouseUp = () => setIsResizingSidebar(false);

    if (isResizingSidebar) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none"; // Prevent text selection while dragging
    } else {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizingSidebar]);

  // Floating Editor resize logic
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizingFloating) return;
      const delta = e.clientX - floatingResizeStartX.current;
      const newWidth = Math.min(800, Math.max(340, floatingResizeStartW.current + delta));
      setFloatingEditorWidth(newWidth);
    };
    const handleMouseUp = () => {
      setIsResizingFloating(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    if (isResizingFloating) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "ew-resize";
      document.body.style.userSelect = "none";
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizingFloating]);

  const handleFloatingDragStart = (e) => {
    if (isFloatingPinned) return;
    if (e.target.closest("button")) return; // Don't drag when clicking buttons (like close)
    setIsDraggingFloating(true);
    setDragOffset({
      x: e.clientX - floatingEditorPos.x,
      y: e.clientY - floatingEditorPos.y,
    });
  };

  const handleFloatingResizeStart = (e) => {
    e.stopPropagation();
    e.preventDefault();
    floatingResizeStartX.current = e.clientX;
    floatingResizeStartW.current = floatingEditorWidth;
    setIsResizingFloating(true);
  };

  const toggleSectionExpaned = (id) => {
    setExpandedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Reset editingCard when changing section or element selection
  useEffect(() => {
    setEditingCard(null);
  }, [selectedSectionId, selectedElement]);

  // CENTRALIZED CHANGE DETECTION
  useEffect(() => {
    if (loading) return;

    // On first load completion, store the baseline
    if (isInitialLoad.current) {
      lastSavedData.current = {
        sections: JSON.stringify(sections),
        pageTitle,
        brandColor,
        seoDescription,
        seoKeywords,
        seoCanonicalUrl,
        seoSlug,
        seoRobotsIndex,
        seoRobotsFollow,
        seoInSitemap,
        seoCustomCode,
        seoBodyCode,
        seoOgTitle,
        seoOgDescription,
        seoOgImage,
        pageBgColor,
        popupWidth,
        popupHeight,
        popupBgColor,
        popupBgOpacity,
      };
      isInitialLoad.current = false;
      console.log("Baseline established");
      return;
    }

    const currentSections = JSON.stringify(sections);
    const hasActuallyChanged =
      currentSections !== lastSavedData.current.sections ||
      pageTitle !== lastSavedData.current.pageTitle ||
      brandColor !== lastSavedData.current.brandColor ||
      seoDescription !== lastSavedData.current.seoDescription ||
      seoKeywords !== lastSavedData.current.seoKeywords ||
      seoCanonicalUrl !== lastSavedData.current.seoCanonicalUrl ||
      seoSlug !== lastSavedData.current.seoSlug ||
      seoRobotsIndex !== lastSavedData.current.seoRobotsIndex ||
      seoRobotsFollow !== lastSavedData.current.seoRobotsFollow ||
      seoInSitemap !== lastSavedData.current.seoInSitemap ||
      seoCustomCode !== lastSavedData.current.seoCustomCode ||
      seoBodyCode !== lastSavedData.current.seoBodyCode ||
      seoOgTitle !== lastSavedData.current.seoOgTitle ||
      seoOgDescription !== lastSavedData.current.seoOgDescription ||
      seoOgImage !== lastSavedData.current.seoOgImage ||
      pageBgColor !== lastSavedData.current.pageBgColor ||
      popupWidth !== lastSavedData.current.popupWidth ||
      popupHeight !== lastSavedData.current.popupHeight ||
      popupBgColor !== lastSavedData.current.popupBgColor ||
      popupBgOpacity !== lastSavedData.current.popupBgOpacity;

    if (hasActuallyChanged) {
      setHasChanges(true);
    } else {
      setHasChanges(false);
    }
  }, [sections, pageTitle, brandColor, seoDescription, seoKeywords, seoCanonicalUrl, seoSlug, seoRobotsIndex, seoRobotsFollow, seoInSitemap, seoCustomCode, seoBodyCode, seoOgTitle, seoOgDescription, seoOgImage, pageBgColor, popupWidth, popupHeight, popupBgColor, popupBgOpacity, loading]);

  // DYNAMIC FONT LOADING FOR PREVIEW
  useEffect(() => {
    if (loading || sections.length === 0) return;

    const fonts = new Set();
    const resolveFont = (f) => {
      if (f === "Primary") return primaryFont;
      if (f === "Secondary") return secondaryFont;
      return f;
    };

    fonts.add(primaryFont);
    fonts.add(secondaryFont);

    sections.forEach((s) => {
      if (!s) return;

      // Native Component fonts
      if (s.style) {
        [
          "titleFont",
          "bodyFont",
          "miniTitleFont",
          "menuFontFamily",
          "cardTitleFont",
          "cardBodyFont",
          "btnFont",
        ].forEach((key) => {
          const f = resolveFont(s.style[key]);
          if (f && f !== "inherit" && f !== "system-ui" && f !== "")
            fonts.add(f);
        });
      }
      // Individual card fonts
      if (s.data?.cards) {
        s.data.cards.forEach((c) => {
          ["titleFont", "descFont", "btnFont"].forEach((key) => {
            const f = resolveFont(c[key]);
            if (f && f !== "inherit" && f !== "system-ui" && f !== "")
              fonts.add(f);
          });
        });
      }
      // Native Blocks fonts
      if (s.blocks) {
        const scanBlocks = (blocks) => {
          blocks.forEach((b) => {
            if (b.styles?.fontFamily) {
              const family = resolveFont(
                b.styles.fontFamily.split(",")[0].replace(/['"]/g, "").trim(),
              );
              if (
                family &&
                family !== "inherit" &&
                family !== "Inter" &&
                family !== "system-ui"
              )
                fonts.add(family);
            }

            if (b.children) scanBlocks(b.children);
          });
        };
        scanBlocks(s.blocks);
      }
    });

    if (fonts.size === 0) return;

    const fontArray = Array.from(fonts);
    const fontQuery = fontArray
      .map(
        (f) =>
          `family=${f.replace(/ /g, "+")}:wght@100;200;300;400;500;600;700;800;900`,
      )
      .join("&");
    const linkId = "dynamic-fonts-link";
    let link = document.getElementById(linkId);

    const url = `https://fonts.googleapis.com/css2?${fontQuery}&display=swap`;

    if (!link) {
      link = document.createElement("link");
      link.id = linkId;
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }

    if (link.href !== url) {
      link.href = url;
      console.log("Loading editor fonts:", fontArray.join(", "));
    }
  }, [sections, loading]);

  // Load page
  useEffect(() => {
    loadPage();
  }, [pageId]);

  const loadPage = async () => {
    setLoading(true);
    // This component is reused across different pageId values (same route,
    // param-only change — React Router does not remount it). Without this reset,
    // isInitialLoad.current stays false from the previously edited resource, so the
    // "establish baseline" branch below never re-runs for the newly loaded one —
    // hasChanges then gets computed against a stale, unrelated resource's baseline
    // instead of the content that was actually just fetched from the DB.
    isInitialLoad.current = true;
    const loadTimeout = setTimeout(() => {
      console.error('loadPage timeout — Supabase não respondeu em 15s');
      setLoading(false);
    }, 15000);
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const isTemplate = searchParams.get("type");
      setTemplateType(isTemplate);

      // 1. Load Page or Template
      let resourceData, resourceError;

      if (isTemplate) {
        const res = await api
          .from("templates")
          .select("*")
          .eq("id", pageId)
          .single();
        resourceData = res.data;
        resourceError = res.error;
      } else {
        const res = await api
          .from("pages")
          .select("*")
          .eq("id", pageId)
          .single();
        resourceData = res.data;
        resourceError = res.error;
      }

      if (resourceError) throw resourceError;
      setPage(resourceData);
      setPageTitle(resourceData.title || "");
      setSeoDescription(resourceData.seo_settings?.description || "");
      setSeoKeywords(resourceData.seo_settings?.keywords || "");
      setSeoCanonicalUrl(resourceData.seo_settings?.canonical_url || "");
      setSeoSlug(resourceData.slug || "");
      setSeoRobotsIndex(resourceData.seo_settings?.robots_index !== false);
      setSeoRobotsFollow(resourceData.seo_settings?.robots_follow !== false);
      setSeoInSitemap(resourceData.seo_settings?.in_sitemap !== false);
      setSeoCustomCode(resourceData.seo_settings?.custom_code || "");
      setSeoBodyCode(resourceData.seo_settings?.body_code || "");
      setSeoOgTitle(resourceData.seo_settings?.og_title || "");
      setSeoOgDescription(resourceData.seo_settings?.og_description || "");
      setSeoOgImage(resourceData.seo_settings?.og_image || "");
      setPageBgColor(resourceData.seo_settings?.page_bg_color || "");
      setBrandColor(resourceData.brand_color || "#1b98e0");
      if (resourceData.project_id) {
        // Fetch project colors and fonts if we have project_id (pages and templates)
        const { data: projData } = await api
          .from("projects")
          .select("project_colors, primary_font, secondary_font")
          .eq("id", resourceData.project_id)
          .single();

        // Fetch all pages of the project for link selection
        const { data: pagesData } = await api
          .from("pages")
          .select("id, title, slug")
          .eq("project_id", resourceData.project_id)
          .order("title", { ascending: true });
        if (pagesData) setProjectPages(pagesData);
        if (projData) {
          setProjectColors(
            projData.project_colors || [resourceData.brand_color || "#1b98e0", "#ffffff", "#1e293b", "#64748b", "", "", "", ""],
          );
          if (projData.primary_font) setPrimaryFont(projData.primary_font);
          if (projData.secondary_font)
            setSecondaryFont(projData.secondary_font);
        }
      } else {
        setProjectColors([resourceData.brand_color || "#1b98e0", "#ffffff", "#1e293b", "#64748b", "", "", "", ""]);
      }

      // Fetch logged in user profile to check active modules
      try {
        const { data: { user } } = await api.auth.getUser();
        if (user) {
          const { data: profile } = await api
            .from("profiles")
            .select("active_modules")
            .eq("id", user.id)
            .single();
          if (profile && profile.active_modules) {
            const modules = typeof profile.active_modules === 'string'
              ? profile.active_modules.split(',').map(m => m.trim()).filter(Boolean)
              : Array.isArray(profile.active_modules)
                ? profile.active_modules
                : [];
            setUserActiveModules(modules);
          }
        }
      } catch (err) {
        console.error("Error fetching user profile for active modules:", err);
      }

      // Ensure templateType is synced with the resource type if query param is missing or to verify
      if (isTemplate && !templateType) setTemplateType(resourceData.type);

      const content =
        typeof resourceData.content === "string"
          ? JSON.parse(resourceData.content)
          : resourceData.content;

      const loadedSections =
        content?.sections && Array.isArray(content.sections)
          ? content.sections
          : Array.isArray(content)
            ? content
            : [];

      setSections(loadedSections);

      if (resourceData?.type === 'popup') {
        setPopupWidth(content?.settings?.popupWidth || 600);
        setPopupHeight(content?.settings?.popupHeight || 400);
        setPopupBgColor(content?.settings?.popupBgColor || "#ffffff");
        setPopupBgOpacity(content?.settings?.popupBgOpacity !== undefined ? content.settings.popupBgOpacity : 100);
      }

      // Expand all sections by default on load
      const initialExpanded = {};
      loadedSections.forEach((s) => {
        if (s.id) initialExpanded[s.id] = true;
      });
      setExpandedSections(initialExpanded);

      // 2. Load Project to check config
      const { data: projectData } = await api
        .from("projects")
        .select("domain, db_host, user_id, privacy_policy_content, terms_of_use_content")
        .eq("id", projectId)
        .single();

      if (projectData) {
        setIsConfigured(!!projectData.domain);
        setPublishedDomain(projectData.domain || null);
        setProjectLegalContent({
          privacyPolicyContent: projectData.privacy_policy_content || '',
          termsOfUseContent: projectData.terms_of_use_content || '',
          legalLinkColor: projectData.legal_link_color || '',
        });
        if (projectData.user_id) {
          try {
            const { data: icData } = await api
              .from("intermediario_credito_data")
              .select("mutuantes_vinculacao")
              .eq("user_id", projectData.user_id)
              .single();
            if (icData?.mutuantes_vinculacao) {
              setSelectedBancos(icData.mutuantes_vinculacao.map(normalizeBankName));
            }
          } catch (err) {
            console.error("Error loading selected bancos:", err);
          }
        }
      }

      // 3. Load Categories, Posts, Menus, Templates, Forms and Global Sections
      const [catsRes, postsRes, menusRes, templatesRes, formsRes, globalSectionsRes] = await Promise.all([
        api.from("categories").select("*").eq("project_id", projectId),
        api
          .from("posts")
          .select("*")
          .eq("project_id", projectId)
          .eq("status", "published")
          .order("created_at", { ascending: false }),
        api.from("menus").select("*").eq("project_id", projectId),
        api
          .from("templates")
          .select("*")
          .eq("project_id", projectId),
        api
          .from("forms")
          .select("id, title, schema, settings, is_published")
          .order("created_at", { ascending: false }),
        api
          .from("global_sections")
          .select("*")
          .eq("project_id", projectId)
          .order("created_at", { ascending: false }),
      ]);

      if (formsRes.data) setForms(formsRes.data);
      if (catsRes.data) setCategories(catsRes.data);
      if (postsRes.data) {
        // Manually map categories since we removed the join query
        const mappedPosts = postsRes.data.map((post) => ({
          ...post,
          categories: catsRes.data?.find((c) => c.id === post.category_id) || null,
        }));
        setAllPosts(mappedPosts);
      }
      if (menusRes.data) setMenus(menusRes.data);
      if (templatesRes.data) setAllTemplates(templatesRes.data);
      if (globalSectionsRes.data) setGlobalSections(globalSectionsRes.data);
      else if (globalSectionsRes.error) console.warn("Error loading global sections:", globalSectionsRes.error.message);

      // Fetch media metadata
      try {
        const bucket = import.meta.env.VITE_STORAGE_BUCKET || 'uploads';
        const { data: metaData, error: metaError } = await api.storage
          .from(bucket)
          .download(`${projectId}/media_metadata.json`);
        
        if (!metaError && metaData) {
          const text = await metaData.text();
          setMediaMetadata(JSON.parse(text || '{}'));
        }
      } catch (err) {
        console.error("Error loading media metadata:", err);
      }
    } catch (err) {
      console.error("Error loading page or project:", err);
    } finally {
      clearTimeout(loadTimeout);
      setLoading(false);
    }
  };

  // Sync page title with tab
  useEffect(() => {
    if (pageTitle) {
      document.title = `${pageTitle} | Section Builder`;
    }
  }, [pageTitle]);

  // Auto-scroll to section helper
  const scrollToSection = (sectionId) => {
    // We wait a tiny bit to ensure DOM is ready if needed,
    // though for existing sections it should be immediate.
    setTimeout(() => {
      const section = sections.find((s) => s.id === sectionId);
      if (!section) return;

      const elementId = section.style?.anchor || section.id;
      const element = document.getElementById(elementId);

      if (element && previewContainerRef.current) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 50);
  };

  // Helper to convert hex to rgb string for CSS variables
  const hexToRgbValues = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return "27, 152, 224";
    return `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`;
  };

  // Update global primary color
  useEffect(() => {
    document.documentElement.style.setProperty("--primary-color", brandColor);
    document.documentElement.style.setProperty(
      "--primary-color-rgb",
      hexToRgbValues(brandColor),
    );
  }, [brandColor]);

  // Redirect if not configured
  useEffect(() => {
    if (!loading && !isConfigured) {
      showNotification("Configuração de infraestrutura pendente. Redirecionando...", "error");
      navigate(`/project/${projectId}`);
    }
  }, [loading, isConfigured, navigate, projectId]);

  // Warning before leaving with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasChanges) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasChanges]);

  // Save with Timeout and Network Check
  const handleSave = async () => {
    // 1. Verificação básica de rede
    if (!navigator.onLine) {
      showNotification("⚠️ Você parece estar offline. Verifique sua conexão com a internet e tente salvar novamente.", "error");
      return;
    }

    // Renova sessão silenciosamente antes de salvar para evitar erro de JWT expirado.
    // Em sessões de edição longas (20+ min) o token pode estar perto de expirar; nesse
    // caso forçamos uma renovação de verdade (não só um getSession passivo), com mais
    // tempo de espera do que o check rápido de rotina.
    try {
      const { data: sessionData } = await Promise.race([
        api.auth.getSession(),
        new Promise((resolve) => setTimeout(() => resolve({ data: null }), 4000)),
      ]);
      const session = sessionData?.session;
      const expiresAt = session?.expires_at;
      const isExpiringSoon = !session || (expiresAt && expiresAt * 1000 - Date.now() < 60000);
      if (isExpiringSoon) {
        await Promise.race([
          api.auth.refreshSession(),
          new Promise((resolve) => setTimeout(resolve, 10000)),
        ]);
      }
    } catch (e) { /* segue mesmo assim */ }

    setSaving(true);

    // Operação principal de salvamento
    const performSave = async () => {
        let error;
        if (templateType) {
          const templateContent = templateType === 'popup'
            ? { sections, settings: { popupWidth, popupHeight, popupBgColor, popupBgOpacity } }
            : sections;
          const result = await api
            .from("templates")
            .update({ content: templateContent })
            .eq("id", pageId);
          error = result.error;
        } else {
          const result = await api
            .from("pages")
            .update({
              title: pageTitle,
              slug: seoSlug || page?.slug,
              content: { sections },
              seo_settings: {
                ...(page?.seo_settings || {}),
                description: seoDescription,
                keywords: seoKeywords,
                canonical_url: seoCanonicalUrl,
                robots_index: seoRobotsIndex,
                robots_follow: seoRobotsFollow,
                in_sitemap: seoInSitemap,
                custom_code: seoCustomCode,
                body_code: seoBodyCode,
                og_title: seoOgTitle,
                og_description: seoOgDescription,
                og_image: seoOgImage,
                page_bg_color: pageBgColor,
              },
            })
            .eq("id", pageId);
          error = result.error;
        }

        if (error) throw error;

        // Atualizar timestamp do projeto (não-crítico)
        try {
          await api
            .from("projects")
            .update({ updated_at: new Date().toISOString() })
            .eq("id", projectId);
        } catch (pErr) {
          console.warn("Erro ao atualizar timestamp do projeto:", pErr);
        }

        // Refresh local page state to update updated_at for the "published" logic
        if (!templateType) {
            const { data } = await api.from("pages").select("updated_at, seo_settings").eq("id", pageId).single();
            if (data) {
                setPage(prev => ({
                    ...prev,
                    ...data,
                    title: pageTitle,
                    slug: seoSlug || prev.slug,
                    content: { sections }
                }));
            }
        }

        return true;
      };

      let lastError = null;
      // Até 2 tentativas: se a 1ª falhar por timeout, renova a sessão de verdade
      // (o token pode ter expirado no meio da edição) e tenta salvar mais uma vez
      // antes de mostrar erro pro usuário.
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error("TIMEOUT_ERROR")), 45000),
          );
          await Promise.race([performSave(), timeoutPromise]);

          lastSavedData.current = {
            sections: JSON.stringify(sections),
            pageTitle,
            brandColor,
            seoDescription,
            seoKeywords,
            seoCanonicalUrl,
            seoSlug,
            seoRobotsIndex,
            seoRobotsFollow,
            seoInSitemap,
            seoCustomCode,
            seoBodyCode,
            seoOgTitle,
            seoOgDescription,
            seoOgImage,
            pageBgColor,
            popupWidth,
            popupHeight,
            popupBgColor,
            popupBgOpacity,
          };
          setHasChanges(false);
          showNotification("Projeto salvo com sucesso", "success");
          lastError = null;
          break;
        } catch (err) {
          lastError = err;
          if (err.message === "TIMEOUT_ERROR" && attempt === 0) {
            try { await api.auth.refreshSession(); } catch (refreshErr) { /* tenta salvar mesmo assim */ }
            continue;
          }
          break;
        }
      }

      if (lastError) {
        console.error("❌ Erro no processo de salvamento:", lastError);

        if (lastError.message === "TIMEOUT_ERROR") {
          showNotification("⏳ O salvamento demorou demais mesmo após renovar a sessão. Verifique sua conexão e tente novamente.", "error");
        } else {
          const errorMsg =
            lastError.message ||
            (typeof lastError === "object" ? JSON.stringify(lastError) : String(lastError));
          showNotification("❌ Erro ao salvar: " + errorMsg, "error");
        }
      } else if (templateType === "header" || templateType === "footer" || templateType === "popup") {
        // Cabeçalho, rodapé e popups são "assados" no HTML de cada página publicada,
        // então uma alteração aqui só aparece no site depois de uma republicação completa.
        setIsPublishing(true);
        setPublishProgress(0);
        setPublishLabel("Republicando o site...");
        try {
          const { data: project } = await api
            .from("projects")
            .select("*")
            .eq("id", projectId)
            .single();
          if (project?.domain) {
            const result = await publishSite(project, {
              onProgress: (pct, label) => {
                setPublishProgress(pct);
                if (label) setPublishLabel(label);
              }
            });
            if (result.success) {
              showNotification("Modelo salvo e site republicado com sucesso!", "success");
            } else {
              showNotification("Modelo salvo, mas falhou ao republicar automaticamente: " + result.message, "error");
            }
          }
        } catch (republishErr) {
          console.error("Erro ao republicar após salvar modelo:", republishErr);
          showNotification("Modelo salvo, mas falhou ao republicar automaticamente: " + republishErr.message, "error");
        } finally {
          setIsPublishing(false);
        }
      }

      setSaving(false);
  };

  // Auto-save configurável pelo usuário (Sistema > Auto-save)
  const hasChangesRef = useRef(false);
  const savingRef = useRef(false);
  const handleSaveRef = useRef(null);
  const dragItemRef = useRef(null);
  const dragOverItemRef = useRef(null);
  useEffect(() => { hasChangesRef.current = hasChanges; }, [hasChanges]);
  useEffect(() => { savingRef.current = saving; }, [saving]);
  // Keep the latest handleSave (closes over the current pageId/sections) available to
  // the autosave interval below without needing to re-arm the interval on every render.
  useEffect(() => { handleSaveRef.current = handleSave; });
  useEffect(() => { setActiveEditTab("content"); }, [selectedElement?.key, selectedSectionId]);
  useEffect(() => {
    if (loading) return;
    try {
      const settings = JSON.parse(localStorage.getItem('blokix_autosave') || '{"enabled":true,"interval":2}');
      if (!settings.enabled) return;
      const ms = Math.max(1, settings.interval || 2) * 60 * 1000;
      const interval = setInterval(() => {
        if (hasChangesRef.current && !savingRef.current) {
          handleSaveRef.current?.();
        }
      }, ms);
      return () => clearInterval(interval);
    } catch {
      return undefined;
    }
  }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePublish = async () => {
    setIsPublishing(true);
    setPublishProgress(0);
    setPublishLabel("Salvando alterações...");

    // 1. Save first
    await handleSave();

    // 2. Start Publishing
    setPublishLabel("Preparando publicação...");
    try {
        // Fetch project for FTP settings
        const { data: project } = await api.from("projects").select("*").eq("id", projectId).single();
        if (!project) throw new Error("Projeto não encontrado");
        setPublishedDomain(project.domain || null);

        const result = await publishSite(project, {
            singlePageId: pageId,
            pageData: page,
            sections: sections,
            onProgress: (pct, label) => {
                setPublishProgress(pct);
                if (label) setPublishLabel(label);
            }
        });

        if (!result.success) throw new Error(result.message);

        // 3. Update publication timestamp in seo_settings
        const newSeoSettings = { 
            ...(page.seo_settings || {}), 
            last_published_at: new Date().toISOString() 
        };

        const { error: updateError } = await api
            .from("pages")
            .update({ seo_settings: newSeoSettings })
            .eq("id", pageId);

        if (updateError) throw updateError;

        // Also mark the project itself as published, so the Dashboard's status
        // (which tracks projects.is_published/published_at independently from
        // this page's own seo_settings.last_published_at) doesn't keep showing
        // "Não Publicado" after a page-level publish.
        await api
            .from("projects")
            .update({ is_published: true, published_at: newSeoSettings.last_published_at })
            .eq("id", projectId);

        // Update local state
        setPage(prev => ({ ...prev, seo_settings: newSeoSettings }));

        showNotification("Página publicada com sucesso!", "success");
    } catch (err) {
        console.error("Erro ao publicar:", err);
        showNotification("❌ Erro ao publicar: " + err.message, "error");
    } finally {
        setIsPublishing(false);
    }
  };

  // Update a section's data
  const updateSectionData = useCallback((sectionId, key, value) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId ? { ...s, data: { ...s.data, [key]: value } } : s,
      ),
    );
    setHasChanges(true);
  }, []);

  const addTopBarItem = (sectionId) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const items = [
          ...(s.data.items || []),
          { icon: "MapPin", text: "Novo Item" },
        ];
        return { ...s, data: { ...s.data, items } };
      }),
    );
    setHasChanges(true);
  };

  const updateTopBarItem = (sectionId, index, key, value) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const items = [...(s.data.items || [])];
        items[index] = { ...items[index], [key]: value };
        return { ...s, data: { ...s.data, items } };
      }),
    );
    setHasChanges(true);
  };

  const removeTopBarItem = (sectionId, index) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const items = (s.data.items || []).filter((_, i) => i !== index);
        return { ...s, data: { ...s.data, items } };
      }),
    );
    setHasChanges(true);
  };

  const addTopBarSocial = (sectionId) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const socials = [
          ...(s.data.socials || []),
          { icon: "Facebook", url: "#" },
        ];
        return { ...s, data: { ...s.data, socials } };
      }),
    );
    setHasChanges(true);
  };

  const updateTopBarSocial = (sectionId, index, key, value) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const socials = [...(s.data.socials || [])];
        socials[index] = { ...socials[index], [key]: value };
        return { ...s, data: { ...s.data, socials } };
      }),
    );
    setHasChanges(true);
  };

  const removeTopBarSocial = (sectionId, index) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const socials = (s.data.socials || []).filter((_, i) => i !== index);
        return { ...s, data: { ...s.data, socials } };
      }),
    );
    setHasChanges(true);
  };

  const addNavbarButton = (sectionId) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const buttons = [
          ...(s.data.buttons || []),
          { text: "Botão", link: "#", variant: "outline" },
        ];
        return { ...s, data: { ...s.data, buttons } };
      }),
    );
    setHasChanges(true);
  };

  const updateNavbarButton = (sectionId, index, key, value) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const buttons = [...(s.data.buttons || [])];
        buttons[index] = { ...buttons[index], [key]: value };
        return { ...s, data: { ...s.data, buttons } };
      }),
    );
    setHasChanges(true);
  };

  const removeNavbarButton = (sectionId, index) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const buttons = (s.data.buttons || []).filter((_, i) => i !== index);
        return { ...s, data: { ...s.data, buttons } };
      }),
    );
    setHasChanges(true);
  };

  const getResponsiveValue = useCallback(
    (style, key) => {
      if (
        previewMode === "mobile" &&
        style?.mobile &&
        style.mobile[key] !== undefined
      ) {
        return style.mobile[key];
      }
      return style?.[key];
    },
    [previewMode],
  );

  // Update a section's style
  const updateSectionStyle = useCallback(
    (sectionId, key, value) => {
      // Properties that should NOT be responsive (always global)
      const globalProps = [
        "hideOnMobile",
        "hideOnDesktop",
        "anchor",
        "customName",
        "showNumbers",
        "layout",
        "imageShadow",
        "showCardBorder",
        "showCardBtnBorder",
        "showHeaderImageShadow",
        "showHeaderImageRounded",
        "style",
        // Hamburger/mobile-menu button — this UI only ever exists on mobile, so a
        // separate "desktop" variant makes no sense. Always save at root level,
        // regardless of which preview device is active while editing it.
        "hamburgerIcon",
        "hamburgerColor",
        "hamburgerSize",
        "hamburgerBgColor",
        "hamburgerBorderWidth",
        "hamburgerBorderColor",
        "hamburgerRadius",
        "mobileMenuBg",
        "mobileMenuTextColor",
      ];
      const isGlobal =
        globalProps.includes(key) ||
        String(key).startsWith("hideOnMobile") ||
        String(key).startsWith("hideOnDesktop");

      // FLAT KEY RULE: If the key already starts with 'mob', it's an explicit mobile override.
      // It must be saved in the ROOT style object, not nested in .mobile.
      const isFlatMobileKey = String(key).startsWith("mob");

      setSections((prev) =>
        prev.map((s) => {
          if (s.id !== sectionId) return s;

          // If it's a flat key OR a global prop, save it in the root style
          if (isGlobal || isFlatMobileKey) {
            return {
              ...s,
              style: {
                ...s.style,
                [key]: value,
              },
            };
          }

          // Otherwise, if in mobile preview, nest it in .mobile (standard behavior for non-flat keys)
          if (previewMode === "mobile") {
            return {
              ...s,
              style: {
                ...s.style,
                mobile: {
                  ...(s.style?.mobile || {}),
                  [key]: value,
                },
              },
            };
          }

          // Standard desktop/root saving
          return { ...s, style: { ...s.style, [key]: value } };
        }),
      );
      setHasChanges(true);
    },
    [previewMode],
  );

  // Right-click "Copiar propriedades" — snapshots every style value that belongs to this
  // text element (Mini Título/Título/Descrição), respecting the current device view
  // exactly like the individual controls already do (via getResponsiveValue). Stored by
  // SUFFIX (Color/Font/Weight/Size/Align/...) rather than the full key name, so it can
  // still be pasted onto an element whose internal field is named differently (e.g. a
  // "Descrição" backed by `subtitle` in some section types vs `description` in others) —
  // compatibility is judged by the element's label, which is what the user actually sees.
  const copyElementProperties = (section, el) => {
    const suffixes =
      el.key === "miniTitle"
        ? [...TEXT_ELEMENT_STYLE_SUFFIXES, ...MINI_TITLE_EXTRA_SUFFIXES]
        : TEXT_ELEMENT_STYLE_SUFFIXES;
    const valuesBySuffix = {};
    suffixes.forEach((suf) => {
      const v = getResponsiveValue(section.style, `${el.key}${suf}`);
      if (v !== undefined && v !== "") valuesBySuffix[suf] = v;
    });
    setCopiedElementProps({ label: el.label, valuesBySuffix });
    showNotification(`Propriedades de "${el.label}" copiadas.`);
  };

  // Right-click "Colar propriedades" — only ever offered for an element with the same
  // label (checked before this is called), applies each copied suffix onto the TARGET's
  // own key prefix via updateSectionStyle, so it lands in the right device slot
  // (desktop/mobile) just like a manual edit would.
  const pasteElementProperties = (sectionId, el) => {
    if (!copiedElementProps || copiedElementProps.label !== el.label) return;
    Object.entries(copiedElementProps.valuesBySuffix).forEach(([suf, v]) => {
      updateSectionStyle(sectionId, `${el.key}${suf}`, v);
    });
    showNotification(`Propriedades coladas em "${el.label}".`);
  };

  // Update gradient color at index
  const updateGradientColor = useCallback(
    (sectionId, index, color) => {
      setSections((prev) =>
        prev.map((s) => {
          if (s.id !== sectionId) return s;

          // If in mobile preview, nest it in .mobile
          if (previewMode === "mobile") {
            const mobileStyle = { ...(s.style?.mobile || {}) };
            const colors = [
              ...(mobileStyle.gradientColors ||
                s.style?.gradientColors || ["#ffffff", "#000000"]),
            ];
            colors[index] = color;
            return {
              ...s,
              style: {
                ...s.style,
                mobile: {
                  ...mobileStyle,
                  gradientColors: colors,
                },
              },
            };
          }

          // Standard desktop/root saving
          const colors = [
            ...(s.style?.gradientColors || ["#ffffff", "#000000"]),
          ];
          colors[index] = color;
          return { ...s, style: { ...s.style, gradientColors: colors } };
        }),
      );
      setHasChanges(true);
    },
    [previewMode],
  );

  // Add new section

  const updateSectionCustomName = (id, newName) => {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, customName: newName } : s)),
    );
    setHasChanges(true);
  };

  const addSection = async (type) => {
    if (type === "store_virtual") {
      const { count, error } = await api
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projectId);
      if (!error && (count || 0) === 0) {
        setShowNoProductsWarning(true);
        return;
      }
    }

    const template = SECTION_TEMPLATES[type];
    const newSection = {
      id: uuidv4(),
      type,
      data: { ...template.defaultData },
      style: { ...template.defaultStyle },
    };
    // Deep clone cards/images arrays
    if (newSection.data.cards) {
      newSection.data.cards = template.defaultData.cards.map((c) => ({ ...c }));
    }
    if (newSection.data.images) {
      newSection.data.images = [...template.defaultData.images];
    }
    if (newSection.data.items) {
      newSection.data.items = template.defaultData.items.map((item) => ({
        ...item,
      }));
    }
    if (newSection.data.testimonials) {
      newSection.data.testimonials = template.defaultData.testimonials.map(
        (t) => ({ ...t }),
      );
    }
    setSections((prev) => [...prev, newSection]);
    setExpandedSections((prev) => ({ ...prev, [newSection.id]: true }));
    setSelectedSectionId(newSection.id);
    setShowAddPanel(false);
    if (!USE_FLOATING_EDITOR) setActiveSidebarTab("sections_edit");
    setHasChanges(true);

    // Scroll to the new section after a short delay to allow the DOM to update
    setTimeout(() => {
      const element = document.getElementById(newSection.id);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 100);
  };

  // Delete section — show custom confirmation modal
  const requestDeleteSection = (id) => {
    setDeleteConfirmId(id);
  };

  const confirmDeleteSection = () => {
    if (!deleteConfirmId) return;
    setSections((prev) => prev.filter((s) => s.id !== deleteConfirmId));
    if (selectedSectionId === deleteConfirmId) setSelectedSectionId(null);
    setHasChanges(true);
    setDeleteConfirmId(null);
  };

  const confirmDeleteItem = () => {
    if (!itemToDelete) return;
    const { sectionId, index, key } = itemToDelete;
    const s = sections.find((sec) => sec.id === sectionId);
    if (s && s.data[key]) {
      const newItems = s.data[key].filter((_, i) => i !== index);
      updateSectionData(sectionId, key, newItems);
    }
    setItemToDelete(null);
  };

  // Move section up/down
  const moveSection = (id, direction) => {
    setSections((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      if (idx < 0) return prev;
      const newIdx = idx + direction;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const arr = [...prev];
      [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
      return arr;
    });
    setHasChanges(true);
  };

  // Clone section
  const cloneSection = (id) => {
    const sectionToClone = sections.find((s) => s.id === id);
    if (!sectionToClone) return;

    // Deep clone the section object
    const newSection = JSON.parse(JSON.stringify(sectionToClone));
    newSection.id = uuidv4();

    // Add " (Cópia)" to name if it exists
    if (newSection.customName) {
      newSection.customName = `${newSection.customName} (Cópia)`;
    }

    const idx = sections.findIndex((s) => s.id === id);
    const newSections = [...sections];
    newSections.splice(idx + 1, 0, newSection);

    setSections(newSections);
    setExpandedSections((prev) => ({ ...prev, [newSection.id]: true }));
    setHasChanges(true);
    setSelectedSectionId(newSection.id);
  };

  // --- Seções Globais: salvar uma seção da página como modelo reutilizável em
  // qualquer outra página do projeto (tabela global_sections), e trazer um modelo
  // salvo de volta pra dentro da página atual como uma seção nova e independente.

  const openSaveGlobalSectionModal = (sectionId) => {
    const section = sections.find((s) => s.id === sectionId);
    if (!section) return;
    setSaveGlobalSectionModal({
      sectionId,
      name: section.customName || SECTION_TEMPLATES[section.type]?.label || "Seção",
    });
  };

  const confirmSaveGlobalSection = async () => {
    if (!saveGlobalSectionModal) return;
    const name = saveGlobalSectionModal.name.trim();
    if (!name) return;
    const section = sections.find((s) => s.id === saveGlobalSectionModal.sectionId);
    if (!section) {
      setSaveGlobalSectionModal(null);
      return;
    }

    setSavingGlobalSection(true);
    try {
      const { data, error } = await api
        .from("global_sections")
        .insert({
          project_id: projectId,
          name,
          type: section.type,
          data: section.data,
          style: section.style,
        })
        .select()
        .single();

      if (error) throw error;
      setGlobalSections((prev) => [data, ...prev]);
      showNotification(`"${name}" salva como Seção Global.`);
      setSaveGlobalSectionModal(null);
    } catch (err) {
      console.error("Error saving global section:", err);
      showNotification("Erro ao salvar Seção Global: " + err.message, "error");
    } finally {
      setSavingGlobalSection(false);
    }
  };

  // Insere uma Seção Global salva como uma seção nova (independente) no fim da página
  // atual — igual ao cloneSection, mas partindo do registro salvo em vez de uma seção
  // já existente na página.
  const addGlobalSectionToPage = (globalSection) => {
    const newSection = {
      id: uuidv4(),
      type: globalSection.type,
      data: JSON.parse(JSON.stringify(globalSection.data || {})),
      style: JSON.parse(JSON.stringify(globalSection.style || {})),
      customName: globalSection.name,
    };
    setSections((prev) => [...prev, newSection]);
    setExpandedSections((prev) => ({ ...prev, [newSection.id]: true }));
    setSelectedSectionId(newSection.id);
    setHasChanges(true);
    if (!USE_FLOATING_EDITOR) setActiveSidebarTab("sections_edit");
    showNotification(`"${globalSection.name}" adicionada à página.`);
  };

  const deleteGlobalSection = async (globalSectionId, name) => {
    if (!confirm(`Excluir a Seção Global "${name}"? Isso não afeta as seções já usadas nas páginas, só remove ela da lista de modelos salvos.`)) return;
    try {
      const { error } = await api.from("global_sections").delete().eq("id", globalSectionId);
      if (error) throw error;
      setGlobalSections((prev) => prev.filter((g) => g.id !== globalSectionId));
    } catch (err) {
      console.error("Error deleting global section:", err);
      showNotification("Erro ao excluir Seção Global: " + err.message, "error");
    }
  };

  // Open media picker
  const openMediaPicker = (callback) => {
    setMediaCallback(() => callback);
    setShowMediaPicker(true);
  };

  // Update a generic card/item in a section
  const updateCard = (sectionId, cardIndex, key, value, dataKey = "cards") => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const items = [...(s.data[dataKey] || [])];
        if (items[cardIndex]) {
          items[cardIndex] = { ...items[cardIndex], [key]: value };
        } else if (cardIndex === items.length) {
          // If it's a new item being built
          items[cardIndex] = { [key]: value };
        }
        return { ...s, data: { ...s.data, [dataKey]: items } };
      }),
    );
    setHasChanges(true);
  };

  const addCard = (sectionId) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const cards = [
          ...(s.data.cards || []),
          {
            icon: "⭐",
            title: "Novo Serviço",
            description: "Descrição aqui.",
            imageUrl: "",
          },
        ];
        return { ...s, data: { ...s.data, cards } };
      }),
    );
    setHasChanges(true);
  };

  const removeCard = (sectionId, cardIndex) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const cards = (s.data.cards || []).filter((_, i) => i !== cardIndex);
        return { ...s, data: { ...s.data, cards } };
      }),
    );
    setHasChanges(true);
  };

  // Add/remove gallery images
  const addGalleryImage = (sectionId, url) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const images = [...(s.data.images || []), { url, alt: "" }];
        return { ...s, data: { ...s.data, images } };
      }),
    );
    setHasChanges(true);
  };

  const removeGalleryImage = (sectionId, index) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const images = (s.data.images || []).filter((_, i) => i !== index);
        return { ...s, data: { ...s.data, images } };
      }),
    );
    setHasChanges(true);
  };

  // FAQ item helpers
  const updateFaqItem = (sectionId, itemIndex, key, value) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const items = [...(s.data.items || [])];
        items[itemIndex] = { ...items[itemIndex], [key]: value };
        return { ...s, data: { ...s.data, items } };
      }),
    );
    setHasChanges(true);
  };

  const addFaqItem = (sectionId) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const items = [
          ...(s.data.items || []),
          { question: "Nova pergunta?", answer: "Resposta aqui." },
        ];
        return { ...s, data: { ...s.data, items } };
      }),
    );
    setHasChanges(true);
  };

  const removeFaqItem = (sectionId, index) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const items = (s.data.items || []).filter((_, i) => i !== index);
        return { ...s, data: { ...s.data, items } };
      }),
    );
    setHasChanges(true);
  };

  // Testimonial helpers
  const updateTestimonial = (sectionId, index, key, value) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const testimonials = [...(s.data.testimonials || [])];
        testimonials[index] = { ...testimonials[index], [key]: value };
        return { ...s, data: { ...s.data, testimonials } };
      }),
    );
    setHasChanges(true);
  };

  const addTestimonial = (sectionId) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const testimonials = [
          ...(s.data.testimonials || []),
          {
            name: "Novo Cliente",
            role: "Cargo",
            company: "Empresa",
            quote: "Depoimento aqui.",
            imageUrl: "",
          },
        ];
        return { ...s, data: { ...s.data, testimonials } };
      }),
    );
    setHasChanges(true);
  };

  const removeTestimonial = (sectionId, index) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const testimonials = (s.data.testimonials || []).filter(
          (_, i) => i !== index,
        );
        return { ...s, data: { ...s.data, testimonials } };
      }),
    );
    setHasChanges(true);
  };

  // Custom Footer helpers
  const addFooterColumn = (sectionId) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const newCol = {
          id: `col-${Date.now()}`,
          type: "menu",
          title: "Novo Menu",
          menuId: "",
        };
        return {
          ...s,
          data: { ...s.data, columns: [...(s.data.columns || []), newCol] },
        };
      }),
    );
    setHasChanges(true);
  };

  const removeFooterColumn = (sectionId, index) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const columns = (s.data.columns || []).filter((_, i) => i !== index);
        return { ...s, data: { ...s.data, columns } };
      }),
    );
    setHasChanges(true);
  };

  const updateFooterColumn = (sectionId, index, key, value) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const columns = [...(s.data.columns || [])];
        const defaultType = index >= 1 ? "links" : "info";
        // Garante que a coluna existe com tipo correto (sobrescreve type para links/info)
        columns[index] = { title: "", items: [], ...(columns[index] || {}), type: defaultType, [key]: value };
        return { ...s, data: { ...s.data, columns } };
      }),
    );
    setHasChanges(true);
  };

  const addFooterSocial = (sectionId, colIndex) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const columns = [...(s.data.columns || [])];
        const col = { ...columns[colIndex] };
        col.socials = [...(col.socials || []), { icon: "Globe", url: "#", size: 20, color: "", targetBlank: true }];
        columns[colIndex] = col;
        return { ...s, data: { ...s.data, columns } };
      }),
    );
    setHasChanges(true);
  };

  const removeFooterSocial = (sectionId, colIndex, socialIndex) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const columns = [...(s.data.columns || [])];
        const col = { ...columns[colIndex] };
        col.socials = (col.socials || []).filter((_, i) => i !== socialIndex);
        columns[colIndex] = col;
        return { ...s, data: { ...s.data, columns } };
      }),
    );
    setHasChanges(true);
  };

  const addFooterLinkItem = (sectionId, colIndex) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const columns = [...(s.data.columns || [])];
        // Sempre força type: "links" para colunas 1-3
        const col = { title: "", ...(columns[colIndex] || {}), type: "links" };
        col.items = [...(col.items || []), { icon: "", label: "Novo Item", url: "#", linkType: "url" }];
        columns[colIndex] = col;
        return { ...s, data: { ...s.data, columns } };
      })
    );
    setHasChanges(true);
  };

  const removeFooterLinkItem = (sectionId, colIndex, itemIndex) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const columns = [...(s.data.columns || [])];
        const col = { ...columns[colIndex] };
        col.items = (col.items || []).filter((_, i) => i !== itemIndex);
        columns[colIndex] = col;
        return { ...s, data: { ...s.data, columns } };
      })
    );
    setHasChanges(true);
  };

  const updateFooterLinkItem = (sectionId, colIndex, itemIndex, key, value) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const columns = [...(s.data.columns || [])];
        const col = { ...columns[colIndex] };
        const items = [...(col.items || [])];
        items[itemIndex] = { ...items[itemIndex], [key]: value };
        col.items = items;
        columns[colIndex] = col;
        return { ...s, data: { ...s.data, columns } };
      })
    );
    setHasChanges(true);
  };

  const updateFooterSocial = (sectionId, colIndex, socialIndex, key, value) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const columns = [...(s.data.columns || [])];
        const col = { ...columns[colIndex] };
        const socials = [...(col.socials || [])];
        socials[socialIndex] = { ...socials[socialIndex], [key]: value };
        col.socials = socials;
        columns[colIndex] = col;
        return { ...s, data: { ...s.data, columns } };
      }),
    );
    setHasChanges(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <LoadingSpinner />
      </div>
    );
  }

  // ==================== RENDER EDIT PANEL ====================
  const renderEditPanel = () => {
    const s = selectedSection;
    if (!s)
      return (
        <div
          style={{
            padding: "60px 40px",
            textAlign: "center",
            color: "var(--editor-text-secondary)",
          }}
        >
          <MousePointer2
            size={40}
            style={{ margin: "0 auto 16px", opacity: 0.3 }}
          />
          <p style={{ fontSize: "14px", fontWeight: "500" }}>
            Selecione um elemento ou camada para editar suas propriedades.
          </p>
        </div>
      );

    if (selectedElement) {
      return (
        <div
          style={{ display: "flex", flexDirection: "column", height: "100%" }}
        >
          {editingCard === null && (
            <div style={{ padding: "12px 16px", background: "var(--editor-bg-secondary)", borderBottom: "1px solid var(--editor-border)" }}>
              <div style={{ display: "flex", background: "var(--editor-bg-deep)", borderRadius: "5px", padding: "3px", gap: "2px" }}>
                <button
                  onClick={() => setActiveEditTab("content")}
                  style={{
                    flex: 1, padding: "7px 8px", fontSize: "12px", fontWeight: activeEditTab === "content" ? "700" : "500",
                    borderRadius: "5px", border: "none", cursor: "pointer",
                    background: activeEditTab === "content" ? "var(--editor-bg-primary)" : "transparent",
                    color: activeEditTab === "content" ? "var(--editor-text-main)" : "var(--editor-text-secondary)",
                    boxShadow: activeEditTab === "content" ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
                    transition: "all 0.15s",
                  }}
                >Conteúdo</button>
                {selectedElement.type !== "info" &&
                 !(selectedElement.type === "footer-col" && selectedElement.colField !== "items" && selectedElement.colField !== "description") &&
                 // Dentro da edição de um item da coluna (ex: "Cantoneiras" dentro de "Produtos"),
                 // esta aba mostraria o estilo do TÍTULO da coluna, não do item — confunde mais
                 // do que ajuda, já que o estilo do item já está todo na aba Conteúdo.
                 !(selectedElement.type === "footer-col" && editingFooterItem?.sectionId === s.id && editingFooterItem?.colIndex === selectedElement.colIndex) && (
                  <button
                    onClick={() => setActiveEditTab("style")}
                    style={{
                      flex: 1, padding: "7px 8px", fontSize: "12px", fontWeight: activeEditTab === "style" ? "700" : "500",
                      borderRadius: "5px", border: "none", cursor: "pointer",
                      background: activeEditTab === "style" ? "var(--editor-bg-primary)" : "transparent",
                      color: activeEditTab === "style" ? "var(--editor-text-main)" : "var(--editor-text-secondary)",
                      boxShadow: activeEditTab === "style" ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
                      transition: "all 0.15s",
                    }}
                  >Estilo</button>
                )}
                {selectedElement.key !== "items" &&
                  selectedElement.key !== "testimonials" &&
                  selectedElement.key !== "images" &&
                  !((s.type === "divided_services" || s.type === "services") && selectedElement.key === "cards") &&
                  !(s.type === "blog" && selectedElement.key === "posts") &&
                  !(s.type === "store_header" && selectedElement.key === "logoUrl") &&
                  selectedElement.type !== "richtext" &&
                  selectedElement.type !== "info" && (
                  <button
                    onClick={() => setActiveEditTab("advanced")}
                    style={{
                      flex: 1, padding: "7px 8px", fontSize: "12px", fontWeight: activeEditTab === "advanced" ? "700" : "500",
                      borderRadius: "5px", border: "none", cursor: "pointer",
                      background: activeEditTab === "advanced" ? "var(--editor-bg-primary)" : "transparent",
                      color: activeEditTab === "advanced" ? "var(--editor-text-main)" : "var(--editor-text-secondary)",
                      boxShadow: activeEditTab === "advanced" ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
                      transition: "all 0.15s",
                    }}
                  >Avançado</button>
                )}
              </div>
            </div>
          )}
          <div
            style={{
              flex: 1,
              overflow: "auto",
              padding: "20px",
              background: "var(--editor-bg-deep)",
              position: "relative",
              zIndex: 10,
            }}
          >
            {renderElementEditor(s, selectedElement)}
          </div>
        </div>
      );
    }

    return (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        {editingCard === null && (
          <div style={{ padding: "12px 16px", background: "var(--editor-bg-secondary)", borderBottom: "1px solid var(--editor-border)" }}>
            <div style={{ display: "flex", background: "var(--editor-bg-deep)", borderRadius: "5px", padding: "3px", gap: "2px" }}>
              <button
                onClick={() => setActiveEditTab("content")}
                style={{
                  flex: 1, padding: "7px 8px", fontSize: "12px", fontWeight: activeEditTab === "content" ? "700" : "500",
                  borderRadius: "5px", border: "none", cursor: "pointer",
                  background: activeEditTab === "content" ? "var(--editor-bg-primary)" : "transparent",
                  color: activeEditTab === "content" ? "var(--editor-text-main)" : "var(--editor-text-secondary)",
                  boxShadow: activeEditTab === "content" ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
                  transition: "all 0.15s",
                }}
              >Geral</button>
              {s.type !== "header_group" && s.type !== "footer_group" && (
                <button
                  onClick={() => setActiveEditTab("style")}
                  style={{
                    flex: 1, padding: "7px 8px", fontSize: "12px", fontWeight: activeEditTab === "style" ? "700" : "500",
                    borderRadius: "5px", border: "none", cursor: "pointer",
                    background: activeEditTab === "style" ? "var(--editor-bg-primary)" : "transparent",
                    color: activeEditTab === "style" ? "var(--editor-text-main)" : "var(--editor-text-secondary)",
                    boxShadow: activeEditTab === "style" ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
                    transition: "all 0.15s",
                  }}
                >Estilo</button>
              )}
              {s.type !== "header_group" && s.type !== "footer_group" && (
                <button
                  onClick={() => setActiveEditTab("advanced")}
                  style={{
                    flex: 1, padding: "7px 8px", fontSize: "12px", fontWeight: activeEditTab === "advanced" ? "700" : "500",
                    borderRadius: "5px", border: "none", cursor: "pointer",
                    background: activeEditTab === "advanced" ? "var(--editor-bg-primary)" : "transparent",
                    color: activeEditTab === "advanced" ? "var(--editor-text-main)" : "var(--editor-text-secondary)",
                    boxShadow: activeEditTab === "advanced" ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
                    transition: "all 0.15s",
                  }}
                >Avançado</button>
              )}
            </div>
          </div>
        )}
        <div
          style={{
            flex: 1,
            overflow: "auto",
            padding: "20px",
            background: "var(--editor-bg-primary)",
            position: "relative",
            zIndex: 10,
          }}
        >
          {(s.type === "header_group" || s.type === "footer_group")
            ? renderSectionGeneral(s)
            : activeEditTab === "content"
              ? renderSectionGeneral(s)
              : activeEditTab === "style"
                ? renderSectionStyles(s)
                : renderSectionAdvanced(s)}
        </div>
      </div>
    );
  };

  // ==================== CONTEXTUAL RENDERERS ====================
  const renderSectionGeneral = (s) => (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

      {/* Info banner para header_group / footer_group */}
      {(s.type === "header_group" || s.type === "footer_group") && (
        <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "5px", padding: "12px 14px", display: "flex", gap: "8px", alignItems: "flex-start" }}>
          <AlertCircle style={{ width: 14, height: 14, color: "#2563eb", flexShrink: 0, marginTop: "1px" }} />
          <p style={{ fontSize: "11px", color: "#1e40af", lineHeight: "1.5", margin: 0 }}>
            A edição do conteúdo e aparência deste {s.type === "header_group" ? "cabeçalho" : "rodapé"} é feita em <strong>Modelos Padrão</strong> no painel do dashboard. Aqui você apenas seleciona qual modelo será exibido nesta página.
          </p>
        </div>
      )}

      {/* Seletor de modelo para header_group / footer_group */}
      {(s.type === "header_group" || s.type === "footer_group") && (() => {
        const templateType = s.type === "header_group" ? "header" : "footer";
        const filtered = allTemplates.filter(t => t.type === templateType);
        const selected = filtered.find(t => String(t.id) === String(s.data.templateId));
        return (
          <div style={{ background: "var(--editor-bg-secondary)", padding: "16px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
            <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "var(--primary-color)", marginBottom: "12px", textTransform: "uppercase" }}>
              {s.type === "header_group" ? "Modelo de Cabeçalho" : "Modelo de Rodapé"}
            </label>
            {filtered.length === 0 ? (
              <p style={{ fontSize: "12px", color: "var(--editor-text-secondary)", margin: 0 }}>
                Nenhum modelo criado ainda. Crie um em <strong>Modelos Padrão</strong>.
              </p>
            ) : (
              <select
                value={s.data.templateId || ""}
                onChange={(e) => updateSectionData(s.id, "templateId", e.target.value)}
                style={{ width: "100%", padding: "10px 12px", fontSize: "13px", border: "1px solid var(--editor-border)", borderRadius: "5px", background: "var(--editor-bg-primary)", color: "var(--editor-text-main)", outline: "none" }}
              >
                <option value="">— Selecionar modelo —</option>
                {filtered.map(t => (
                  <option key={t.id} value={t.id}>{t.name || t.title}</option>
                ))}
              </select>
            )}
            {selected && (
              <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginTop: "8px", marginBottom: 0 }}>
                Modelo selecionado: <strong>{selected.name || selected.title}</strong>
              </p>
            )}
          </div>
        );
      })()}

      {s.type === "store_header" && (
        <div style={{ background: "var(--editor-bg-secondary)", padding: "16px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
          <label style={sectionLabelStyle}>Cabeçalho da Loja</label>
          <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginTop: 0, marginBottom: "12px" }}>
            Selecione um item (Logotipo, Barra de Pesquisa, Categorias, Cadastrar/Entrar, Cesta) na árvore de camadas para configurar seu conteúdo e estilo individualmente.
          </p>
          <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>
            Página do Catálogo
          </label>
          {(() => {
            const currentSlug = s.data.storePageSlug || "";
            const matchesExisting = projectPages.some((p) => p.slug === currentSlug);
            return (
              <select
                value={currentSlug}
                onChange={(e) => updateSectionData(s.id, "storePageSlug", e.target.value)}
                style={{ width: "100%", padding: "10px 12px", fontSize: "13px", border: "1px solid var(--editor-border)", borderRadius: "5px", outline: "none", background: "var(--editor-bg-primary)", color: "var(--editor-text-main)", boxSizing: "border-box" }}
              >
                <option value="">— Selecionar página —</option>
                {currentSlug && !matchesExisting && (
                  <option value={currentSlug}>{currentSlug} (página não encontrada)</option>
                )}
                {projectPages.map((p) => (
                  <option key={p.id} value={p.slug}>{p.title || p.slug}</option>
                ))}
              </select>
            );
          })()}
          <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginTop: "6px", marginBottom: 0 }}>
            Escolha a página que tem a vitrine de produtos ("Listar Produtos") — a busca e as categorias do cabeçalho levam pra lá.
          </p>
        </div>
      )}

      {s.type === "store_virtual" && (
        <div style={{ background: "var(--editor-bg-secondary)", padding: "16px", borderRadius: "5px", border: "1px solid var(--editor-border)", display: "flex", flexDirection: "column", gap: "10px" }}>
          <label style={sectionLabelStyle}>Filtros da Vitrine</label>
          <Toggle
            label="Mostrar filtros laterais"
            checked={s.data.showSidebarFilters === true}
            onChange={(v) => updateSectionData(s.id, "showSidebarFilters", v)}
          />
          {s.data.showSidebarFilters === true && (
            <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", margin: 0 }}>
              Com os filtros ativados, todos os produtos ativos da loja são exibidos (o campo "Quantidade de Produtos" deixa de se aplicar).
            </p>
          )}
        </div>
      )}

      <div
        style={{
          marginBottom: "16px",
          background: "var(--editor-bg-secondary)",
          padding: "16px",
          borderRadius: "5px",
          border: "1px solid var(--editor-border)",
        }}
      >
        <label style={sectionLabelStyle}>Identificação</label>
        <label
          style={{
            display: "block",
            fontSize: "11px",
            color: "var(--editor-text-secondary)",
            marginBottom: "6px",
          }}
        >
          Nome da Seção
        </label>
        <input
          style={{
            width: "100%",
            padding: "10px 12px",
            fontSize: "13px",
            border: "1px solid var(--editor-border)",
            borderRadius: "5px",
            outline: "none",
            background: "var(--editor-bg-primary)",
            color: "var(--editor-text-main)",
          }}
          value={s.customName || ""}
          onChange={(e) => updateSectionCustomName(s.id, e.target.value)}
          placeholder="Ex: Hero Inicial"
        />
      </div>

      <div
        style={{
          marginBottom: "16px",
          background: "var(--editor-bg-secondary)",
          padding: "16px",
          borderRadius: "5px",
          border: "1px solid var(--editor-border)",
        }}
      >
        <AnchorInput
          value={s.style?.anchor || ""}
          onChange={(v) => updateSectionStyle(s.id, "anchor", v)}
        />
      </div>

      {/* Clonar/Excluir/Salvar como Seção Global saíram daqui — agora vivem só no
          menu de contexto (botão direito na seção), pra padronizar essas ações em
          um único lugar em vez de duplicá-las entre painel e menu. */}
    </div>
  );

  const renderSectionStyles = (s) => (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {!(templateType === "popup" && s.type === "rich_text") && (
        <div
          style={{
            padding: "16px",
            background: "var(--editor-bg-secondary)",
            borderRadius: "5px",
            border: "1px solid var(--editor-border)",
          }}
        >
          <label style={sectionLabelStyle}>Layout do Container</label>
          <div
            style={{
              display: "flex",
              gap: "6px",
              background: "var(--editor-bg-primary)",
              padding: "4px",
              borderRadius: "5px",
              border: "1px solid var(--editor-border)",
              marginBottom:
                (s.style?.layout || "boxed") === "boxed" ? "16px" : "0px",
            }}
          >
            <button
              onClick={() => updateSectionStyle(s.id, "layout", "boxed")}
              style={{
                flex: 1,
                padding: "8px",
                fontSize: "11px",
                borderRadius: "5px",
                border: "none",
                cursor: "pointer",
                background:
                  (s.style?.layout || "boxed") === "boxed"
                    ? "var(--editor-border)"
                    : "transparent",
                color:
                  (s.style?.layout || "boxed") === "boxed"
                    ? "var(--primary-color)"
                    : "#64748b",
                fontWeight: "700",
              }}
            >
              {" "}
              Em caixa
            </button>
            <button
              onClick={() => updateSectionStyle(s.id, "layout", "full")}
              style={{
                flex: 1,
                padding: "8px",
                fontSize: "11px",
                borderRadius: "5px",
                border: "none",
                cursor: "pointer",
                background:
                  s.style?.layout === "full" ? "var(--editor-border)" : "transparent",
                color:
                  s.style?.layout === "full" ? "var(--primary-color)" : "#64748b",
                fontWeight: "700",
              }}
            >
              {" "}
              Largura Total
            </button>
          </div>

          {(s.style?.layout || "boxed") === "boxed" && (
            <div style={{ marginTop: "0px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "11px",
                  color: "var(--editor-text-secondary)",
                  marginBottom: "8px",
                }}
              >
                Largura Máxima (px)
              </label>
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <input
                  type="range"
                  min="800"
                  max="1920"
                  step="10"
                  value={s.style?.maxWidth || 1140}
                  onChange={(e) =>
                    updateSectionStyle(s.id, "maxWidth", parseInt(e.target.value))
                  }
                  style={{ flex: 1, accentColor: "var(--primary-color)" }}
                />
                <NumberInput
                  value={s.style?.maxWidth || 1140}
                  onChange={(e) =>
                    updateSectionStyle(s.id, "maxWidth", parseInt(e.target.value))
                  }
                  style={{
                    width: "60px",
                    background: "var(--editor-bg-primary)",
                    border: "1px solid var(--editor-border)",
                    borderRadius: "5px",
                    color: "var(--editor-text-main)",
                    fontSize: "12px",
                    padding: "4px",
                    textAlign: "center",
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {(s.type === "header" || s.type === "contact_form") && (
        <div
          style={{
            padding: "16px",
            background: "var(--editor-bg-secondary)",
            borderRadius: "5px",
            border: "1px solid var(--editor-border)",
          }}
        >
          {s.type === "contact_form" && (
            <div style={{ marginBottom: "16px" }}>
              <label style={sectionLabelStyle}>Modelo de Visualização</label>
              <div
                style={{
                  display: "flex",
                  gap: "6px",
                  background: "var(--editor-bg-primary)",
                  padding: "4px",
                  borderRadius: "5px",
                  border: "1px solid var(--editor-border)",
                  marginTop: "8px",
                }}
              >
                {[
                  { id: "content", label: "Formulário + Texto" },
                  { id: "image", label: "Formulário + Imagem" },
                ].map((opt) => {
                  const isActive = (s.data.contactViewMode || "content") === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => updateSectionData(s.id, "contactViewMode", opt.id)}
                      style={{
                        flex: 1,
                        padding: "8px",
                        fontSize: "11px",
                        borderRadius: "5px",
                        border: "none",
                        cursor: "pointer",
                        background: isActive ? "var(--editor-border)" : "transparent",
                        color: isActive ? "var(--primary-color)" : "#64748b",
                        fontWeight: "700",
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <label style={sectionLabelStyle}>
            {s.type === "contact_form" ? "Posição do Formulário" : "Posição da imagem"}
          </label>
          <div
            style={{
              display: "flex",
              gap: "6px",
              background: "var(--editor-bg-primary)",
              padding: "4px",
              borderRadius: "5px",
              border: "1px solid var(--editor-border)",
              marginBottom: "16px",
            }}
          >
            <button
              onClick={() =>
                updateSectionData(s.id, "layoutDirection", "imageLeft")
              }
              style={{
                flex: 1,
                padding: "8px",
                fontSize: "10px",
                borderRadius: "5px",
                border: "none",
                cursor: "pointer",
                background:
                  (s.data.layoutDirection || "imageLeft") === "imageLeft"
                    ? "var(--editor-border)"
                    : "transparent",
                color:
                  (s.data.layoutDirection || "imageLeft") === "imageLeft"
                    ? "var(--primary-color)"
                    : "#64748b",
                fontWeight: "700",
              }}
            >
              {s.type === "contact_form" ? "Formulário à Esquerda" : "Imagem à Esquerda"}
            </button>
            <button
              onClick={() =>
                updateSectionData(s.id, "layoutDirection", "imageRight")
              }
              style={{
                flex: 1,
                padding: "8px",
                fontSize: "10px",
                borderRadius: "5px",
                border: "none",
                cursor: "pointer",
                background:
                  s.data.layoutDirection === "imageRight"
                    ? "var(--editor-border)"
                    : "transparent",
                color:
                  s.data.layoutDirection === "imageRight"
                    ? "var(--primary-color)"
                    : "#64748b",
                fontWeight: "700",
              }}
            >
              {s.type === "contact_form" ? "Formulário à Direita" : "Imagem à Direita"}
            </button>
          </div>

          <label
            style={{
              display: "block",
              fontSize: "11px",
              fontWeight: "600",
              color: "var(--editor-text-secondary)",
              marginBottom: "12px",
            }}
          >
            Alinhamento do Conteúdo
          </label>
          <div
            style={{
              display: "flex",
              gap: "6px",
              background: "var(--editor-bg-primary)",
              padding: "4px",
              borderRadius: "5px",
              border: "1px solid var(--editor-border)",
            }}
          >
            {[
              { id: "left", label: "Esquerda", icon: "AlignLeft" },
              { id: "center", label: "Centro", icon: "AlignCenter" },
              { id: "right", label: "Direita", icon: "AlignRight" },
            ].map((align) => {
              const Icon = LucideIcons[align.icon] || LucideIcons.AlignLeft;
              // Hero/Formulário leem essa chave no formato "achatado" (mobTextAlignment
              // na raiz), igual titleAlign/descriptionAlign/miniTitleAlign — não no
              // style.mobile.textAlignment aninhado que getResponsiveValue usaria.
              const textAlignKey = previewMode === "mobile" ? "mobTextAlignment" : "textAlignment";
              const isActive = ((previewMode === "mobile" ? s.style?.mobTextAlignment : null) || s.style?.textAlignment || "left") === align.id;
              return (
                <button
                  key={align.id}
                  onClick={() =>
                    updateSectionStyle(s.id, textAlignKey, align.id)
                  }
                  style={{
                    flex: 1,
                    padding: "8px",
                    fontSize: "10px",
                    borderRadius: "5px",
                    border: "none",
                    cursor: "pointer",
                    background: isActive ? "var(--editor-border)" : "transparent",
                    color: isActive ? "var(--primary-color)" : "#64748b",
                    fontWeight: "700",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Icon size={14} />
                  {align.label}
                </button>
              );
            })}
          </div>

          {(s.type === "header" || (s.type === "contact_form" && s.data.contactViewMode === "image")) && (
            <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "16px", marginTop: "16px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: "600",
                  color: "var(--editor-text-secondary)",
                  marginBottom: "12px",
                }}
              >
                Alinhamento Vertical da Imagem
              </label>
              <div
                style={{
                  display: "flex",
                  gap: "6px",
                  background: "var(--editor-bg-primary)",
                  padding: "4px",
                  borderRadius: "5px",
                  border: "1px solid var(--editor-border)",
                }}
              >
                {[
                  { id: "top", label: "Topo", icon: "AlignVerticalJustifyStart" },
                  { id: "center", label: "Centro", icon: "AlignVerticalJustifyCenter" },
                  { id: "bottom", label: "Base", icon: "AlignVerticalJustifyEnd" },
                ].map((align) => {
                  const Icon = LucideIcons[align.icon] || LucideIcons.AlignVerticalJustifyCenter;
                  const isActive = (getResponsiveValue(s.style, "imageVerticalAlign") || "center") === align.id;
                  return (
                    <button
                      key={align.id}
                      onClick={() => updateSectionStyle(s.id, "imageVerticalAlign", align.id)}
                      style={{
                        flex: 1,
                        padding: "8px",
                        fontSize: "10px",
                        borderRadius: "5px",
                        border: "none",
                        cursor: "pointer",
                        background: isActive ? "var(--editor-border)" : "transparent",
                        color: isActive ? "var(--primary-color)" : "#64748b",
                        fontWeight: "700",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <Icon size={14} />
                      {align.label}
                    </button>
                  );
                })}
              </div>
              <p
                style={{
                  fontSize: "11px",
                  color: "var(--editor-text-secondary)",
                  marginTop: "8px",
                }}
              >
                "Topo"/"Base" colam a imagem na borda da seção, ignorando o espaçamento
                interno só para ela — o restante do conteúdo mantém o espaçamento normal.
              </p>
            </div>
          )}
        </div>
      )}

      <div
        style={{
          padding: "16px",
          background: "var(--editor-bg-secondary)",
          borderRadius: "5px",
          border: "1px solid var(--editor-border)",
        }}
      >
        <label style={sectionLabelStyle}>Fundo da Seção</label>
        <div
          style={{
            display: "flex",
            gap: "8px",
            marginBottom: "16px",
            background: "var(--editor-bg-primary)",
            padding: "4px",
            borderRadius: "5px",
          }}
        >
          {["solid", "gradient", "image"].map((type) => {
            const currentType =
              getResponsiveValue(s.style, "backgroundType") || "solid";
            const isActive = currentType === type;
            return (
              <button
                key={type}
                onClick={() => updateSectionStyle(s.id, "backgroundType", type)}
                style={{
                  flex: 1,
                  padding: "8px 4px",
                  fontSize: "11px",
                  borderRadius: "5px",
                  cursor: "pointer",
                  fontWeight: "700",
                  border: "none",
                  background: isActive ? "var(--primary-color)" : "transparent",
                  color: isActive ? "#fff" : "#64748b",
                }}
              >
                {type === "solid"
                  ? "Sólido"
                  : type === "gradient"
                    ? "Gradiente"
                    : "Imagem"}
              </button>
            );
          })}
        </div>

        {getResponsiveValue(s.style, "backgroundType") === "solid" && (
          <ColorInput
            presets={projectColors}
            label="Cor de Fundo"
            value={getResponsiveValue(s.style, "backgroundColor")}
            onChange={(v) => updateSectionStyle(s.id, "backgroundColor", v)}
            device={previewMode}
          />
        )}

        {getResponsiveValue(s.style, "backgroundType") === "gradient" && (
          <div
            style={{ display: "flex", flexDirection: "column", gap: "12px" }}
          >
            <div
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              <ColorInput
                presets={projectColors}
                label="Cor 1"
                value={getResponsiveValue(s.style, "gradientColors")?.[0]}
                onChange={(v) => updateGradientColor(s.id, 0, v)}
                device={previewMode}
              />
              <ColorInput
                presets={projectColors}
                label="Cor 2"
                value={getResponsiveValue(s.style, "gradientColors")?.[1]}
                onChange={(v) => updateGradientColor(s.id, 1, v)}
                device={previewMode}
              />
              <ColorInput
                presets={projectColors}
                label="Cor 3"
                value={getResponsiveValue(s.style, "gradientColors")?.[2]}
                onChange={(v) => updateGradientColor(s.id, 2, v)}
                device={previewMode}
              />
            </div>

            <div>
              <label
                style={{
                  fontSize: "11px",
                  fontWeight: "600",
                  color: "var(--editor-text-secondary)",
                  display: "block",
                  marginBottom: "8px",
                }}
              >
                Ângulo (
                {parseInt(getResponsiveValue(s.style, "gradientDirection")) ||
                  135}
                °)
              </label>
              <div
                style={{ display: "flex", gap: "8px", alignItems: "center" }}
              >
                <input
                  type="range"
                  min="0"
                  max="360"
                  step="1"
                  value={
                    parseInt(
                      getResponsiveValue(s.style, "gradientDirection"),
                    ) || 135
                  }
                  onChange={(e) =>
                    updateSectionStyle(
                      s.id,
                      "gradientDirection",
                      e.target.value + "deg",
                    )
                  }
                  style={{ flex: 1, accentColor: "var(--primary-color)" }}
                />
                <NumberInput
                  value={
                    parseInt(
                      getResponsiveValue(s.style, "gradientDirection"),
                    ) || 135
                  }
                  onChange={(e) =>
                    updateSectionStyle(
                      s.id,
                      "gradientDirection",
                      e.target.value + "deg",
                    )
                  }
                  style={{
                    width: "50px",
                    background: "var(--editor-bg-primary)",
                    border: "1px solid var(--editor-border)",
                    borderRadius: "5px",
                    color: "var(--editor-text-main)",
                    fontSize: "12px",
                    padding: "4px",
                    textAlign: "center",
                  }}
                />
              </div>
            </div>

            <div
              style={{
                borderTop: "1px solid var(--editor-border)",
                paddingTop: "12px",
                marginTop: "4px",
              }}
            >
              <Toggle
                label="Gradiente Animado "
                checked={
                  getResponsiveValue(s.style, "animateGradient") || false
                }
                onChange={(v) => updateSectionStyle(s.id, "animateGradient", v)}
              />
            </div>
          </div>
        )}

        {getResponsiveValue(s.style, "backgroundType") === "image" && (
          <div
            style={{ display: "flex", flexDirection: "column", gap: "12px" }}
          >
            {getResponsiveValue(s.style, "backgroundImage") && (
              <div
                style={{
                  position: "relative",
                  height: "120px",
                  borderRadius: "5px",
                  overflow: "hidden",
                  border: "1px solid var(--editor-border)",
                  marginBottom: "8px",
                }}
              >
                <img
                  src={normalizeImageUrl(
                    getResponsiveValue(s.style, "backgroundImage"),
                  )}
                  alt="bg"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
                <button
                  onClick={() =>
                    updateSectionStyle(s.id, "backgroundImage", "")
                  }
                  style={{
                    position: "absolute",
                    top: "8px",
                    right: "8px",
                    background: "rgba(239, 68, 68, 0.9)",
                    color: "white",
                    border: "none",
                    borderRadius: "5px",
                    width: "28px",
                    height: "28px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backdropFilter: "blur(4px)",
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            )}
            <button
              onClick={() =>
                openMediaPicker((url) => {
                  updateSectionStyle(s.id, "backgroundImage", url);
                  setShowMediaPicker(false);
                })
              }
              style={{
                width: "100%",
                padding: "12px",
                background: "var(--primary-color)",
                color: "white",
                border: "none",
                borderRadius: "5px",
                cursor: "pointer",
                fontSize: "12px",
                fontWeight: "700",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <LucideImage size={18} />{" "}
              {getResponsiveValue(s.style, "backgroundImage")
                ? "Alterar Imagem"
                : "Escolher Imagem"}
            </button>

            <div
              style={{
                borderTop: "1px solid var(--editor-border)",
                paddingTop: "12px",
                marginTop: "12px",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              <ColorInput
                presets={projectColors}
                label="Cor da Sobreposição"
                value={
                  getResponsiveValue(s.style, "overlayColor") || "#000000"
                }
                onChange={(v) =>
                  updateSectionStyle(s.id, "overlayColor", v)
                }
                device={previewMode}
              />

              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "8px",
                  }}
                >
                  <span style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>
                    Opacidade da Sobreposição
                  </span>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "var(--primary-color)",
                    }}
                  >
                    {Math.round(
                      (getResponsiveValue(s.style, "overlayOpacity") || 0) *
                        100,
                    )}
                    %
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={getResponsiveValue(s.style, "overlayOpacity") || 0}
                  onChange={(e) =>
                    updateSectionStyle(
                      s.id,
                      "overlayOpacity",
                      parseFloat(e.target.value),
                    )
                  }
                  style={{
                    width: "100%",
                    accentColor: "var(--primary-color)",
                    cursor: "pointer",
                  }}
                />
              </div>
            </div>

            {getResponsiveValue(s.style, "backgroundImage") && (
              <div style={{ marginTop: "12px" }}>
                <Toggle
                  label="Efeito Parallax"
                  checked={
                    getResponsiveValue(s.style, "backgroundAttachment") ===
                    "fixed"
                  }
                  onChange={(v) =>
                    updateSectionStyle(
                      s.id,
                      "backgroundAttachment",
                      v ? "fixed" : "scroll",
                    )
                  }
                />
              </div>
            )}
          </div>
        )}
      </div>

      {s.type === "navbar" && (
        <div
          style={{
            padding: "16px",
            background: "var(--editor-bg-secondary)",
            borderRadius: "5px",
            border: "1px solid var(--editor-border)",
          }}
        >
          <label style={sectionLabelStyle}>Comportamento ao Rolar</label>
          <div style={{ marginTop: "12px" }}>
            <Toggle
              label="Fixar cabeçalho ao rolar (sticky)"
              checked={getResponsiveValue(s.style, "sticky") !== false}
              onChange={(v) => updateSectionStyle(s.id, "sticky", v)}
            />
          </div>
          {getResponsiveValue(s.style, "sticky") !== false && (
            <div
              style={{
                borderTop: "1px solid var(--editor-border)",
                paddingTop: "12px",
                marginTop: "12px",
              }}
            >
              <ColorInput
                presets={projectColors}
                label="Cor de Fundo ao Rolar"
                value={getResponsiveValue(s.style, "scrollBgColor")}
                onChange={(v) => updateSectionStyle(s.id, "scrollBgColor", v)}
                device={previewMode}
              />
              <p
                style={{
                  fontSize: "11px",
                  color: "var(--editor-text-secondary)",
                  marginTop: "6px",
                  marginBottom: "12px",
                }}
              >
                Aplicada assim que a página é rolada — útil quando o fundo do
                cabeçalho é transparente sobre uma imagem/vídeo de topo.
              </p>
              <FontSizeInput
                label="Efeito Blur ao Rolar"
                value={getResponsiveValue(s.style, "scrollBlur") || "0px"}
                onChange={(v) => updateSectionStyle(s.id, "scrollBlur", v)}
                min={0}
                max={30}
                device={previewMode}
              />
              <p
                style={{
                  fontSize: "11px",
                  color: "var(--editor-text-secondary)",
                  marginTop: "6px",
                }}
              >
                Desfoca o que está por trás do cabeçalho ao rolar (efeito
                vidro fosco). Use com uma cor semitransparente pra um visual
                translúcido.
              </p>
            </div>
          )}
        </div>
      )}

      <div
        style={{
          padding: "16px",
          background: "var(--editor-bg-secondary)",
          borderRadius: "5px",
          border: "1px solid var(--editor-border)",
        }}
      >
        <label style={sectionLabelStyle}>Borda da Seção</label>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            marginTop: "12px",
          }}
        >
          <FontSizeInput
            label="Espessura"
            value={getResponsiveValue(s.style, "borderWidth") || "0px"}
            onChange={(v) => updateSectionStyle(s.id, "borderWidth", v)}
            min={0}
            max={20}
            device={previewMode}
          />
          <BorderSidesInput
            label="Lados da Borda"
            value={getResponsiveValue(s.style, "borderSides")}
            onChange={(v) => updateSectionStyle(s.id, "borderSides", v)}
            device={previewMode}
          />
          <div>
            <label
              style={{
                fontSize: "11px",
                fontWeight: "600",
                color: "var(--editor-text-secondary)",
                marginBottom: "8px",
                display: "block",
              }}
            >
              Estilo da Borda
            </label>
            <div
              style={{
                display: "flex",
                gap: "6px",
                background: "var(--editor-bg-primary)",
                padding: "4px",
                borderRadius: "5px",
                border: "1px solid var(--editor-border)",
              }}
            >
              {[
                { value: "solid", label: "Sólida" },
                { value: "dashed", label: "Tracejada" },
                { value: "dotted", label: "Pontilhada" },
              ].map((opt) => {
                const isActive =
                  (getResponsiveValue(s.style, "borderStyle") || "solid") ===
                  opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() =>
                      updateSectionStyle(s.id, "borderStyle", opt.value)
                    }
                    style={{
                      flex: 1,
                      padding: "8px 4px",
                      fontSize: "11px",
                      borderRadius: "5px",
                      cursor: "pointer",
                      fontWeight: "700",
                      border: "none",
                      background: isActive
                        ? "var(--editor-border)"
                        : "transparent",
                      color: isActive ? "var(--primary-color)" : "#64748b",
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
          <ColorInput
            presets={projectColors}
            label="Cor da Borda"
            value={getResponsiveValue(s.style, "borderColor") || "#e2e8f0"}
            onChange={(v) => updateSectionStyle(s.id, "borderColor", v)}
            device={previewMode}
          />
          <div
            style={{
              borderTop: "1px solid var(--editor-border)",
              paddingTop: "16px",
            }}
          >
            <FontSizeInput
              label="Arredondamento"
              value={getResponsiveValue(s.style, "borderRadius") || "0px"}
              onChange={(v) => updateSectionStyle(s.id, "borderRadius", v)}
              min={0}
              max={100}
              device={previewMode}
            />
          </div>
        </div>
      </div>

      {s.type === "custom_footer" && (
        <div
          style={{
            padding: "16px",
            background: "var(--editor-bg-secondary)",
            borderRadius: "5px",
            border: "1px solid var(--editor-border)",
          }}
        >
          <label
            style={{
              display: "block",
              fontSize: "11px",
              fontWeight: "600",
              color: "var(--editor-text-secondary)",
              marginBottom: "12px",
            }}
          >
            Alinhamento do Conteúdo
          </label>
          <div
            style={{
              display: "flex",
              gap: "6px",
              background: "var(--editor-bg-primary)",
              padding: "4px",
              borderRadius: "5px",
              border: "1px solid var(--editor-border)",
            }}
          >
            {[
              { id: "left", label: "Esquerda", icon: "AlignLeft" },
              { id: "center", label: "Centro", icon: "AlignCenter" },
              { id: "right", label: "Direita", icon: "AlignRight" },
            ].map((align) => {
              const Icon = LucideIcons[align.icon] || LucideIcons.AlignLeft;
              // Mesma convenção "achatada" usada pelo Alinhamento do Conteúdo de
              // Hero/Formulário (ver acima) — mobFooterContentAlign na raiz, não
              // aninhado em style.mobile.
              const alignKey = previewMode === "mobile" ? "mobFooterContentAlign" : "footerContentAlign";
              const isActive = ((previewMode === "mobile" ? s.style?.mobFooterContentAlign : null) || s.style?.footerContentAlign || "left") === align.id;
              return (
                <button
                  key={align.id}
                  onClick={() => updateSectionStyle(s.id, alignKey, align.id)}
                  style={{
                    flex: 1,
                    padding: "8px",
                    fontSize: "10px",
                    borderRadius: "5px",
                    border: "none",
                    cursor: "pointer",
                    background: isActive ? "var(--editor-border)" : "transparent",
                    color: isActive ? "var(--primary-color)" : "#64748b",
                    fontWeight: "700",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Icon size={14} />
                  {align.label}
                </button>
              );
            })}
          </div>
          <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", margin: "10px 0 0" }}>
            Alinha logotipo, textos, links e ícones de todas as colunas do rodapé.
          </p>
        </div>
      )}

      <div style={{ padding: "0px" }}>
        <SpacingInput
          label="Espaçamento Interno"
          type="padding"
          values={
            previewMode === "mobile" ? s.style?.mobile || {} : s.style || {}
          }
          onChange={(vals) => {
            Object.entries(vals).forEach(([k, v]) =>
              updateSectionStyle(s.id, k, v),
            );
          }}
          device={previewMode}
        />

        <div style={{ height: "12px" }} />

        <SpacingInput
          label="Margem Externa"
          type="margin"
          values={
            previewMode === "mobile" ? s.style?.mobile || {} : s.style || {}
          }
          onChange={(vals) => {
            Object.entries(vals).forEach(([k, v]) =>
              updateSectionStyle(s.id, k, v),
            );
          }}
          device={previewMode}
        />

        {s.type === "header" && (
          <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "16px", marginTop: "12px" }}>
            <FontSizeInput
              label="Espaçamento entre Elementos"
              value={getResponsiveValue(s.style, "contentGap") || "24px"}
              onChange={(v) => updateSectionStyle(s.id, "contentGap", v)}
              min={0}
              max={80}
              device={previewMode}
            />
          </div>
        )}
      </div>
    </div>
  );

  const renderSectionAdvanced = (s) => (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div
        style={{
          padding: "16px",
          background: "var(--editor-bg-secondary)",
          borderRadius: "5px",
          border: "1px solid var(--editor-border)",
        }}
      >
        <label style={sectionLabelStyle}>Responsividade</label>
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <Toggle
            label="Ocultar no Geral"
            checked={s.data.hideSection || false}
            onChange={(v) => updateSectionData(s.id, "hideSection", v)}
          />
          <Toggle
            label="Ocultar no Desktop"
            checked={s.style?.hideOnDesktop || false}
            onChange={(v) => updateSectionStyle(s.id, "hideOnDesktop", v)}
          />
          <Toggle
            label="Ocultar no Mobile"
            checked={s.style?.hideOnMobile || false}
            onChange={(v) => updateSectionStyle(s.id, "hideOnMobile", v)}
          />
        </div>
      </div>
    </div>
  );

  const renderElementEditor = (s, el) => {
    const prefix = el.key.charAt(0).toUpperCase() + el.key.slice(1);
    const hideKey = `hide${prefix}`;
    // footer-col elements live nested inside s.data.columns[colIndex], keyed by
    // their real data field (colField), not the synthetic el.key used for the tree —
    // so their "hide" flag must be stored/read from the column itself.
    const isFooterCol = el.type === "footer-col";
    const footerColHideKey = isFooterCol
      ? `hide${el.colField.charAt(0).toUpperCase() + el.colField.slice(1)}`
      : null;
    // store-search/categories/auth/cart don't use a separate hideX flag — their
    // own el.key (showSearch, showCategories, showAuth, showCart) already IS the
    // on/off flag, so "Ocultar no Geral" just toggles that flag directly instead.
    const isStoreToggleEl = ["store-search", "store-categories", "store-auth", "store-cart", "store-cep-check"].includes(el.type);
    const isHidden = isStoreToggleEl
      ? s.data[el.key] === false
      : isFooterCol
        ? (s.data.columns?.[el.colIndex]?.[footerColHideKey] === true)
        : s.data[hideKey] === true;

    const containerStyle = {
      marginBottom: "16px",
      background: "var(--editor-bg-secondary)",
      padding: "16px",
      borderRadius: "5px",
      border: "1px solid var(--editor-border)",
    };
    const subLabelStyle = {
      fontSize: "11px",
      fontWeight: "800",
      color: "var(--primary-color)",
      marginBottom: "12px",
      display: "block",
      textTransform: "uppercase",
    };

    if (activeEditTab === "advanced") {
      if ((s.type === "gallery" || s.type === "bancos" || s.type === "carrocel_imagens") && el.key === "images") return null;
      // Logo do Cabeçalho da Loja deve estar sempre visível — não tem aba Avançado.
      if (s.type === "store_header" && el.key === "logoUrl") return null;
      const isHiddenDesk = s.style?.[`hideOnDesktop${prefix}`] === true;
      const isHiddenMob = s.style?.[`hideOnMobile${prefix}`] === true;

      return (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={containerStyle}>
            <label style={subLabelStyle}>Responsividade</label>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            >
              <Toggle
                label="Ocultar no Geral"
                checked={isHidden}
                onChange={(v) =>
                  isStoreToggleEl
                    ? updateSectionData(s.id, el.key, !v)
                    : isFooterCol
                      ? updateFooterColumn(s.id, el.colIndex, footerColHideKey, v)
                      : updateSectionData(s.id, hideKey, v)
                }
              />
              <Toggle
                label="Ocultar no Desktop"
                checked={isHiddenDesk}
                onChange={(v) =>
                  updateSectionStyle(s.id, `hideOnDesktop${prefix}`, v)
                }
              />
              <Toggle
                label="Ocultar no Mobile"
                checked={isHiddenMob}
                onChange={(v) =>
                  updateSectionStyle(s.id, `hideOnMobile${prefix}`, v)
                }
              />
            </div>
          </div>
        </div>
      );
    }

    if (activeEditTab === "style" && el.type === "footer-col" && el.colField === "items") {
      const col = (s.data.columns || [])[el.colIndex] || {};
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={containerStyle}>
            <label style={subLabelStyle}>TIPOGRAFIA</label>
            <span style={{ fontSize: "10px", color: "var(--primary-color)", fontWeight: "800", textTransform: "uppercase", display: "block", marginBottom: "10px" }}>TÍTULO</span>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <FontFamilyInput label="Fonte" value={col.titleFont || ""} onChange={(v) => updateFooterColumn(s.id, el.colIndex, "titleFont", v)} />
              <FontWeightInput label="Peso" value={col.titleWeight || ""} onChange={(v) => updateFooterColumn(s.id, el.colIndex, "titleWeight", v)} />
              <FontSizeInput label="Tamanho" value={col.titleSize || "16px"} onChange={(v) => updateFooterColumn(s.id, el.colIndex, "titleSize", v)} min={10} max={60} />
              <ColorInput presets={projectColors} label="Cor do Título" value={col.titleColor || ""} onChange={(v) => updateFooterColumn(s.id, el.colIndex, "titleColor", v)} />
            </div>
          </div>
        </div>
      );
    }

    if (activeEditTab === "style" && el.type === "footer-col" && el.colField === "description") {
      const col = (s.data.columns || [])[el.colIndex] || {};
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={containerStyle}>
            <label style={subLabelStyle}>TIPOGRAFIA</label>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <FontFamilyInput label="Fonte" value={col.descFont || ""} onChange={(v) => updateFooterColumn(s.id, el.colIndex, "descFont", v)} />
              <FontWeightInput label="Peso" value={col.descWeight || ""} onChange={(v) => updateFooterColumn(s.id, el.colIndex, "descWeight", v)} />
              <FontSizeInput label="Tamanho" value={col.descSize || "14px"} onChange={(v) => updateFooterColumn(s.id, el.colIndex, "descSize", v)} min={10} max={36} />
              <ColorInput presets={projectColors} label="Cor do Texto" value={col.descColor || ""} onChange={(v) => updateFooterColumn(s.id, el.colIndex, "descColor", v)} />
            </div>
          </div>
        </div>
      );
    }

    if (activeEditTab === "style" && el.type === "richtext") {
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={containerStyle}>
            <label style={subLabelStyle}>Aparência</label>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                  <label style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>Opacidade</label>
                  <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--primary-color)" }}>{s.style?.contentOpacity ?? 100}%</span>
                </div>
                <input type="range" min="0" max="100" step="5"
                  value={s.style?.contentOpacity ?? 100}
                  onChange={(e) => updateSectionStyle(s.id, "contentOpacity", Number(e.target.value))}
                  style={{ width: "100%", accentColor: "var(--primary-color)" }} />
              </div>
              <ColorInput presets={projectColors} label="Cor de Link" value={s.style?.contentLinkColor || ""} onChange={(v) => updateSectionStyle(s.id, "contentLinkColor", v)} />
              <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", margin: 0 }}>
                Cor aplicada aos links dentro do texto. Sem uma cor escolhida, o link herda a cor do texto ao redor.
              </p>
            </div>
          </div>
          <div style={containerStyle}>
            <label style={subLabelStyle}>Layout</label>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                <label style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>Largura Máxima</label>
                <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--primary-color)" }}>{s.style?.contentMaxWidth || 900}px</span>
              </div>
              <input type="range" min="400" max="1400" step="20"
                value={s.style?.contentMaxWidth || 900}
                onChange={(e) => updateSectionStyle(s.id, "contentMaxWidth", Number(e.target.value))}
                style={{ width: "100%", accentColor: "var(--primary-color)" }} />
            </div>
          </div>
        </div>
      );
    }

    if (activeEditTab === "style" && el.type === "store-product-card") {
      const shadowOptions = [
        { value: "none", label: "Nenhuma" },
        { value: "sm", label: "Leve" },
        { value: "md", label: "Média" },
        { value: "lg", label: "Forte" },
      ];
      const textStyleGroup = (label, prefix, defaults) => (
        <div style={containerStyle} key={prefix}>
          <label style={subLabelStyle}>{label}</label>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <FontFamilyInput label="Fonte" value={s.style[`${prefix}Font`] || ""} onChange={(v) => updateSectionStyle(s.id, `${prefix}Font`, v)} />
            <FontWeightInput label="Peso" value={s.style[`${prefix}Weight`] || defaults.weight} onChange={(v) => updateSectionStyle(s.id, `${prefix}Weight`, v)} />
            <ColorInput presets={projectColors} label="Cor" value={s.style[`${prefix}Color`] || defaults.color} onChange={(v) => updateSectionStyle(s.id, `${prefix}Color`, v)} />
          </div>
        </div>
      );

      return (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={containerStyle}>
            <label style={subLabelStyle}>Borda e Sombra</label>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <FontSizeInput label="Espessura da Borda" value={s.style.productCardBorderWidth || "1px"} onChange={(v) => updateSectionStyle(s.id, "productCardBorderWidth", v)} min={0} max={20} />
              <ColorInput presets={projectColors} label="Cor da Borda" value={s.style.productCardBorderColor || "#e2e8f0"} onChange={(v) => updateSectionStyle(s.id, "productCardBorderColor", v)} />
              <FontSizeInput label="Raio da Borda" value={s.style.productCardBorderRadius || "12px"} onChange={(v) => updateSectionStyle(s.id, "productCardBorderRadius", v)} min={0} max={60} />
              <div>
                <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>Sombra</label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "6px" }}>
                  {shadowOptions.map((opt) => (
                    <button key={opt.value} onClick={() => updateSectionStyle(s.id, "productCardShadow", opt.value)}
                      style={{ padding: "8px 4px", fontSize: "11px", borderRadius: "5px", border: "1px solid var(--editor-border)", fontWeight: "700", background: (s.style.productCardShadow || "none") === opt.value ? "var(--primary-color)" : "var(--editor-bg-primary)", color: (s.style.productCardShadow || "none") === opt.value ? "white" : "#64748b", cursor: "pointer" }}
                    >{opt.label}</button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {textStyleGroup("Nome do Produto", "productCardTitle", { weight: "600", color: "#1e293b" })}
          {textStyleGroup("Marca", "productCardBrand", { weight: "400", color: "#94a3b8" })}
          {textStyleGroup("Preço Riscado", "productCardOldPrice", { weight: "400", color: "#94a3b8" })}
          {textStyleGroup("Preço Atual", "productCardPrice", { weight: "700", color: "#0f172a" })}

          <div style={containerStyle}>
            <label style={subLabelStyle}>Botão Comprar</label>
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <FontFamilyInput label="Fonte" value={s.style.productCardBtnFont || ""} onChange={(v) => updateSectionStyle(s.id, "productCardBtnFont", v)} />
                <FontWeightInput label="Peso" value={s.style.productCardBtnWeight || "700"} onChange={(v) => updateSectionStyle(s.id, "productCardBtnWeight", v)} />
              </div>
              <FontSizeInput label="Tamanho do Texto" value={s.style.productCardBtnSize || "13px"} onChange={(v) => updateSectionStyle(s.id, "productCardBtnSize", v)} min={10} max={24} />
              <FontSizeInput label="Raio da Borda" value={s.style.productCardBtnRadius || "8px"} onChange={(v) => updateSectionStyle(s.id, "productCardBtnRadius", v)} min={0} max={100} />
              <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "16px" }}>
                <label style={subLabelStyle}>Bordas e Cores</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <FontSizeInput label="Espessura da Borda" value={s.style.productCardBtnBorderWidth || "0px"} onChange={(v) => updateSectionStyle(s.id, "productCardBtnBorderWidth", v)} min={0} max={20} />
                  <ColorInput presets={projectColors} label="Cor da Borda" value={s.style.productCardBtnBorderColor || "transparent"} onChange={(v) => updateSectionStyle(s.id, "productCardBtnBorderColor", v)} />
                  <ColorInput presets={projectColors} label="Cor do Texto" value={s.style.productCardBtnTextColor || "#ffffff"} onChange={(v) => updateSectionStyle(s.id, "productCardBtnTextColor", v)} />
                  <ColorInput presets={projectColors} label="Cor do Fundo" value={s.style.productCardBtnBgColor || s.style.accentColor || "#1e293b"} onChange={(v) => updateSectionStyle(s.id, "productCardBtnBgColor", v)} />
                </div>
              </div>
              <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "16px" }}>
                <label style={subLabelStyle}>Estado Hover</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <FontSizeInput label="Espessura da Borda Hover" value={s.style.productCardBtnHoverBorderWidth || "0px"} onChange={(v) => updateSectionStyle(s.id, "productCardBtnHoverBorderWidth", v)} min={0} max={20} />
                  <ColorInput presets={projectColors} label="Cor da Borda Hover" value={s.style.productCardBtnHoverBorderColor || "transparent"} onChange={(v) => updateSectionStyle(s.id, "productCardBtnHoverBorderColor", v)} />
                  <ColorInput presets={projectColors} label="Cor do Texto Hover" value={s.style.productCardBtnHoverColor || ""} onChange={(v) => updateSectionStyle(s.id, "productCardBtnHoverColor", v)} />
                  <ColorInput presets={projectColors} label="Cor do Fundo Hover" value={s.style.productCardBtnHoverBgColor || ""} onChange={(v) => updateSectionStyle(s.id, "productCardBtnHoverBgColor", v)} />
                </div>
              </div>
              <SpacingInput
                label="Espaçamento Interno"
                type="productCardBtnPadding"
                values={previewMode === "mobile" ? (s.style?.mobile || {}) : s.style}
                device={previewMode}
                onChange={(vals) => { Object.entries(vals).forEach(([k, v]) => updateSectionStyle(s.id, k, v)); }}
              />
            </div>
          </div>

          <div style={containerStyle}>
            <label style={subLabelStyle}>Espaçamento Interno do Card</label>
            <SpacingInput
              label="Espaçamento Interno"
              type="productCardPadding"
              values={previewMode === "mobile" ? (s.style?.mobile || {}) : s.style}
              device={previewMode}
              onChange={(vals) => { Object.entries(vals).forEach(([k, v]) => updateSectionStyle(s.id, k, v)); }}
            />
          </div>
        </div>
      );
    }

    if (activeEditTab === "style" && el.type !== "richtext") {
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {el.type === "text" && (() => {
            // Mini Título/Título/Descrição usam uma convenção de responsividade diferente
            // do resto do app: em vez de aninhar em style.mobile.X, o valor mobile fica
            // numa chave "achatada" mobXxx na raiz (é isso que SectionRenderer.jsx e
            // componentRenderers.js sempre leram pra esses 5 campos — ver comentário em
            // MiniTitle no SectionRenderer). Usar getResponsiveValue/updateSectionStyle
            // "normais" aqui gravava em style.mobile.X, uma gaveta que a renderização
            // nunca olha — por isso Cor/Fonte/Peso/Tamanho/Alinhamento pareciam não fazer
            // nada quando editados com o preview Mobile ativo.
            const capKey = el.key.charAt(0).toUpperCase() + el.key.slice(1);
            const isMobilePrev = previewMode === "mobile";
            const elKeyFor = (suf) => (isMobilePrev ? `mob${capKey}${suf}` : `${el.key}${suf}`);
            const getElVal = (suf) => {
              if (isMobilePrev) {
                const mobVal = s.style?.[`mob${capKey}${suf}`];
                if (mobVal !== undefined && mobVal !== "") return mobVal;
              }
              return s.style?.[`${el.key}${suf}`];
            };
            return (
            <div style={containerStyle}>
              <label style={subLabelStyle}>Tipografia e Cores</label>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                <ColorInput
                  presets={projectColors}
                  label={`Cor do ${el.label}`}
                  value={getElVal('Color') || getResponsiveValue(s.style, 'textColor') || (s.type === 'header' ? '#ffffff' : '#1e293b')}
                  onChange={(v) =>
                    updateSectionStyle(s.id, elKeyFor('Color'), v)
                  }
                  device={previewMode}
                />
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <FontFamilyInput
                    label="Fonte"
                    value={getElVal('Font') || ""}
                    onChange={(v) =>
                      updateSectionStyle(s.id, elKeyFor('Font'), v)
                    }
                  />
                  <FontWeightInput
                    label="Peso"
                    value={getElVal('Weight') || ""}
                    onChange={(v) =>
                      updateSectionStyle(s.id, elKeyFor('Weight'), v)
                    }
                  />
                </div>
                <FontSizeInput
                  label="Tamanho"
                  value={getElVal('Size') || "16px"}
                  onChange={(v) => updateSectionStyle(s.id, elKeyFor('Size'), v)}
                  min={12}
                  max={120}
                  device={previewMode}
                />
                <AlignmentInput
                  label="Alinhamento"
                  value={
                    getElVal('Align') ||
                    (s.type === 'header'
                      ? ((isMobilePrev ? s.style?.mobTextAlignment : null) || s.style?.textAlignment || "left")
                      : "center")
                  }
                  onChange={(v) => updateSectionStyle(s.id, elKeyFor('Align'), v)}
                />

                {el.key === "miniTitle" && (
                  <div
                    style={{
                      marginTop: "8px",
                      paddingTop: "16px",
                      borderTop: "1px solid var(--editor-border)",
                    }}
                  >
                    <label style={subLabelStyle}>Estilo da Tarja</label>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "12px",
                      }}
                    >
                      <ColorInput
                        presets={projectColors}
                        label="Fundo"
                        value={getElVal("Bg") || ""}
                        onChange={(v) =>
                          updateSectionStyle(s.id, elKeyFor("Bg"), v)
                        }
                        device={previewMode}
                        // A opacidade da tarja é o slider dedicado logo abaixo (grava em
                        // "...BgOpacity", separado da cor) — manter a do ColorInput também
                        // ligada duplicava o controle e, pior, se usada, o render ignora o
                        // slider de baixo (hexToRgba devolve um rgba() já pronto sem
                        // reaplicar a opacidade separada).
                        showOpacity={false}
                      />
                      <div style={{ marginTop: "4px" }}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            marginBottom: "4px",
                          }}
                        >
                          <span style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>
                            Opacidade
                          </span>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: "700",
                              color: "var(--primary-color)",
                            }}
                          >
                            {Math.round((getElVal("BgOpacity") ?? 1) * 100)}
                            %
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={getElVal("BgOpacity") ?? 1}
                          onChange={(e) =>
                            updateSectionStyle(
                              s.id,
                              elKeyFor("BgOpacity"),
                              parseFloat(e.target.value),
                            )
                          }
                          style={{
                            width: "100%",
                            accentColor: "var(--primary-color)",
                          }}
                        />
                      </div>
                      <SpacingInput
                        label="Espaçamento Interno"
                        value={getElVal("Padding") || (getElVal("Bg") ? "6px 16px 6px 16px" : "0px 0px 0px 0px")}
                        onChange={(v) => updateSectionStyle(s.id, elKeyFor("Padding"), v)}
                        device={previewMode}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
            );
          })()}

          {el.type === "form" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={containerStyle}>
                <label style={subLabelStyle}>Rótulos (Labels)</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <ColorInput presets={projectColors} label="Cor do Rótulo" value={s.style?.formLabelColor || "#334155"} onChange={(v) => updateSectionStyle(s.id, "formLabelColor", v)} />
                  <FontFamilyInput label="Fonte" value={s.style?.formLabelFont || ""} onChange={(v) => updateSectionStyle(s.id, "formLabelFont", v)} />
                  <FontWeightInput label="Peso" value={s.style?.formLabelWeight || "600"} onChange={(v) => updateSectionStyle(s.id, "formLabelWeight", v)} />
                  <FontSizeInput label="Tamanho da Fonte" value={s.style?.formLabelSize || "14px"} onChange={(v) => updateSectionStyle(s.id, "formLabelSize", v)} min={8} max={40} />
                </div>
              </div>

              <div style={containerStyle}>
                <label style={subLabelStyle}>Campos (Inputs)</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <ColorInput presets={projectColors} label="Cor de Fundo" value={s.style?.formInputBgColor || "#ffffff"} onChange={(v) => updateSectionStyle(s.id, "formInputBgColor", v)} />
                  <ColorInput presets={projectColors} label="Cor do Texto" value={s.style?.formInputTextColor || "#1e293b"} onChange={(v) => updateSectionStyle(s.id, "formInputTextColor", v)} />
                  <FontSizeInput label="Tamanho da Fonte" value={s.style?.formInputSize || "14px"} onChange={(v) => updateSectionStyle(s.id, "formInputSize", v)} min={8} max={40} />
                  <FontSizeInput label="Espessura da Borda" value={s.style?.formInputBorderWidth || "1px"} onChange={(v) => updateSectionStyle(s.id, "formInputBorderWidth", v)} min={0} max={10} />
                  <ColorInput presets={projectColors} label="Cor da Borda" value={s.style?.formInputBorderColor || "#cbd5e1"} onChange={(v) => updateSectionStyle(s.id, "formInputBorderColor", v)} />
                  <FontSizeInput label="Raio da Borda" value={s.style?.formInputRadius || "8px"} onChange={(v) => updateSectionStyle(s.id, "formInputRadius", v)} min={0} max={60} />
                  <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "12px", display: "flex", flexDirection: "column", gap: "12px" }}>
                    <label style={{ fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)" }}>Placeholder</label>
                    <ColorInput presets={projectColors} label="Cor do Placeholder" value={s.style?.formPlaceholderColor || "#94a3b8"} onChange={(v) => updateSectionStyle(s.id, "formPlaceholderColor", v)} />
                    <FontFamilyInput label="Fonte" value={s.style?.formPlaceholderFont || ""} onChange={(v) => updateSectionStyle(s.id, "formPlaceholderFont", v)} />
                    <FontWeightInput label="Peso" value={s.style?.formPlaceholderWeight || ""} onChange={(v) => updateSectionStyle(s.id, "formPlaceholderWeight", v)} />
                  </div>
                </div>
              </div>

              <div style={containerStyle}>
                <label style={subLabelStyle}>Botão de Envio</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <FontFamilyInput label="Fonte" value={s.style?.formButtonFont || ""} onChange={(v) => updateSectionStyle(s.id, "formButtonFont", v)} />
                  <FontWeightInput label="Peso" value={s.style?.formButtonWeight || "700"} onChange={(v) => updateSectionStyle(s.id, "formButtonWeight", v)} />
                  <FontSizeInput label="Tamanho da Fonte" value={s.style?.formButtonSize || "15px"} onChange={(v) => updateSectionStyle(s.id, "formButtonSize", v)} min={8} max={40} />
                  <FontSizeInput label="Raio da Borda" value={s.style?.formButtonRadius || "8px"} onChange={(v) => updateSectionStyle(s.id, "formButtonRadius", v)} min={0} max={60} />
                  <ColorInput presets={projectColors} label="Cor do Texto" value={s.style?.formButtonTextColor || "#ffffff"} onChange={(v) => updateSectionStyle(s.id, "formButtonTextColor", v)} />
                  <ColorInput presets={projectColors} label="Cor de Fundo" value={s.style?.formButtonBgColor || "#7c3aed"} onChange={(v) => updateSectionStyle(s.id, "formButtonBgColor", v)} />
                  <ColorInput presets={projectColors} label="Cor de Fundo no Hover" value={s.style?.formButtonHoverBgColor || ""} onChange={(v) => updateSectionStyle(s.id, "formButtonHoverBgColor", v)} />
                </div>
              </div>

              <div style={containerStyle}>
                <label style={subLabelStyle}>Texto de Aceite (Termos)</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <FontWeightInput label="Peso" value={s.style?.formConsentWeight || "400"} onChange={(v) => updateSectionStyle(s.id, "formConsentWeight", v)} />
                  <FontSizeInput label="Tamanho da Fonte" value={s.style?.formConsentSize || "12px"} onChange={(v) => updateSectionStyle(s.id, "formConsentSize", v)} min={8} max={24} />
                  <ColorInput presets={projectColors} label="Cor do Texto" value={s.style?.formConsentTextColor || "#64748b"} onChange={(v) => updateSectionStyle(s.id, "formConsentTextColor", v)} />
                  <ColorInput presets={projectColors} label="Cor do Link" value={s.style?.formConsentLinkColor || "#9333ea"} onChange={(v) => updateSectionStyle(s.id, "formConsentLinkColor", v)} />
                </div>
              </div>

              <div style={containerStyle}>
                <label style={subLabelStyle}>Cartão do Formulário</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <ColorInput presets={projectColors} label="Cor de Fundo" value={s.style?.formCardBgColor || "#ffffff"} onChange={(v) => updateSectionStyle(s.id, "formCardBgColor", v)} />
                  <FontSizeInput label="Raio da Borda" value={s.style?.formCardRadius || "12px"} onChange={(v) => updateSectionStyle(s.id, "formCardRadius", v)} min={0} max={60} />
                  <FontSizeInput label="Espessura da Borda" value={s.style?.formCardBorderWidth || "0px"} onChange={(v) => updateSectionStyle(s.id, "formCardBorderWidth", v)} min={0} max={20} />
                  <ColorInput presets={projectColors} label="Cor da Borda" value={s.style?.formCardBorderColor || "transparent"} onChange={(v) => updateSectionStyle(s.id, "formCardBorderColor", v)} />
                  <Toggle label="Mostrar Sombra" checked={s.style?.formCardShadow !== false} onChange={(v) => updateSectionStyle(s.id, "formCardShadow", v)} />
                  <FontSizeInput label="Espaço entre Campos" value={s.style?.formFieldsGap || "24px"} onChange={(v) => updateSectionStyle(s.id, "formFieldsGap", v)} min={0} max={80} />
                  <SpacingInput label="Espaçamento Interno" value={s.style?.formCardPadding || "32px 32px 32px 32px"} onChange={(v) => updateSectionStyle(s.id, "formCardPadding", v)} device={previewMode} />
                </div>
              </div>
            </div>
          )}

          {el.type === "list" && s.type === "blog" && el.key === "posts" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={containerStyle}>
                <label style={subLabelStyle}>Título do Card</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <FontFamilyInput label="Fonte" value={s.style?.cardTitleFont || ""} onChange={(v) => updateSectionStyle(s.id, "cardTitleFont", v)} />
                  <FontWeightInput label="Peso" value={s.style?.cardTitleWeight || ""} onChange={(v) => updateSectionStyle(s.id, "cardTitleWeight", v)} />
                  <FontSizeInput label="Tamanho" value={s.style?.cardTitleSize || "18px"} onChange={(v) => updateSectionStyle(s.id, "cardTitleSize", v)} min={10} max={60} />
                  <ColorInput presets={projectColors} label="Cor" value={s.style?.cardTitleColor || "#1e293b"} onChange={(v) => updateSectionStyle(s.id, "cardTitleColor", v)} />
                </div>
              </div>
              <div style={containerStyle}>
                <label style={subLabelStyle}>Texto Curto</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <FontFamilyInput label="Fonte" value={s.style?.cardBodyFont || ""} onChange={(v) => updateSectionStyle(s.id, "cardBodyFont", v)} />
                  <FontWeightInput label="Peso" value={s.style?.cardBodyWeight || ""} onChange={(v) => updateSectionStyle(s.id, "cardBodyWeight", v)} />
                  <FontSizeInput label="Tamanho" value={s.style?.cardBodySize || "14px"} onChange={(v) => updateSectionStyle(s.id, "cardBodySize", v)} min={10} max={40} />
                  <ColorInput presets={projectColors} label="Cor" value={s.style?.cardDescColor || "#64748b"} onChange={(v) => updateSectionStyle(s.id, "cardDescColor", v)} />
                </div>
              </div>
              <div style={containerStyle}>
                <label style={subLabelStyle}>Botão "Leia Mais"</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <FontFamilyInput label="Fonte" value={s.style?.readMoreBtnFont || ""} onChange={(v) => updateSectionStyle(s.id, "readMoreBtnFont", v)} />
                  <FontWeightInput label="Peso" value={s.style?.readMoreBtnWeight || ""} onChange={(v) => updateSectionStyle(s.id, "readMoreBtnWeight", v)} />
                  <FontSizeInput label="Tamanho do Texto" value={s.style?.readMoreBtnSize || "14px"} onChange={(v) => updateSectionStyle(s.id, "readMoreBtnSize", v)} min={10} max={40} />
                  <FontSizeInput label="Raio da Borda" value={s.style?.readMoreBtnRadius || "8px"} onChange={(v) => updateSectionStyle(s.id, "readMoreBtnRadius", v)} min={0} max={100} />
                  <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "16px" }}>
                    <label style={subLabelStyle}>Bordas e Cores</label>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: "12px", padding: "12px", background: "var(--editor-bg-secondary)", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                        <FontSizeInput label="Espessura da Borda" value={s.style?.readMoreBtnBorderWidth || "0px"} onChange={(v) => updateSectionStyle(s.id, "readMoreBtnBorderWidth", v)} min={0} max={20} />
                        <ColorInput presets={projectColors} label="Cor da Borda" value={s.style?.readMoreBtnBorderColor || "transparent"} onChange={(v) => updateSectionStyle(s.id, "readMoreBtnBorderColor", v)} />
                      </div>
                      <ColorInput presets={projectColors} label="Cor do Texto" value={s.style?.readMoreBtnTextColor || "#ffffff"} onChange={(v) => updateSectionStyle(s.id, "readMoreBtnTextColor", v)} />
                      <ColorInput presets={projectColors} label="Cor do Fundo" value={s.style?.readMoreBtnBgColor || "var(--primary-color)"} onChange={(v) => updateSectionStyle(s.id, "readMoreBtnBgColor", v)} />
                    </div>
                  </div>
                  <div style={{ padding: "16px", background: "var(--editor-bg-secondary)", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                    <label style={{ fontSize: "11px", color: "var(--primary-color)", fontWeight: "800", marginBottom: "16px", display: "block", textTransform: "uppercase", letterSpacing: "1px" }}>Estado Hover</label>
                    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                      <ColorInput presets={projectColors} label="Cor da Borda Hover" value={s.style?.readMoreBtnHoverBorderColor || "transparent"} onChange={(v) => updateSectionStyle(s.id, "readMoreBtnHoverBorderColor", v)} />
                      <ColorInput presets={projectColors} label="Texto no Hover" value={s.style?.readMoreBtnHoverColor || "#ffffff"} onChange={(v) => updateSectionStyle(s.id, "readMoreBtnHoverColor", v)} />
                      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        <ColorInput presets={projectColors} label="Fundo no Hover" value={s.style?.readMoreBtnHoverBgColor || "#0052cc"} onChange={(v) => updateSectionStyle(s.id, "readMoreBtnHoverBgColor", v)} showOpacity={false} />
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                            <span style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>Opacidade Hover</span>
                            <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--primary-color)" }}>{Math.round((s.style?.readMoreBtnHoverBgOpacity ?? 1) * 100)}%</span>
                          </div>
                          <input type="range" min="0" max="1" step="0.05"
                            value={s.style?.readMoreBtnHoverBgOpacity ?? 1}
                            onChange={(e) => updateSectionStyle(s.id, "readMoreBtnHoverBgOpacity", parseFloat(e.target.value))}
                            style={{ width: "100%", accentColor: "var(--primary-color)", cursor: "pointer" }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  <SpacingInput label="Espaçamento Interno" type="readMoreBtnPadding" values={previewMode === "mobile" ? (s.style?.mobile || {}) : s.style} device={previewMode} onChange={(vals) => { Object.entries(vals).forEach(([k, v]) => updateSectionStyle(s.id, k, v)); }} />
                </div>
              </div>
            </div>
          )}

          {el.type === "list" && !(s.type === "blog" && el.key === "posts") && (
            <div
              style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            >
                  {s.type === "top_bar" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <div style={containerStyle}>
                        <label style={subLabelStyle}>Posicionamento dos Itens</label>
                        <div style={{ display: "flex", gap: "6px" }}>
                          {[
                            { value: "flex-start", label: "Esquerda" },
                            { value: "center", label: "Centro" },
                            { value: "flex-end", label: "Direita" },
                          ].map((opt) => (
                            <button
                              key={opt.value}
                              onClick={() => updateSectionStyle(s.id, "itemsAlign", opt.value)}
                              style={{
                                flex: 1,
                                padding: "8px 4px",
                                fontSize: "11px",
                                borderRadius: "5px",
                                border: "1px solid var(--editor-border)",
                                background: (s.style?.itemsAlign || "center") === opt.value ? "var(--primary-color)" : "var(--editor-bg-primary)",
                                color: (s.style?.itemsAlign || "center") === opt.value ? "white" : "#64748b",
                                cursor: "pointer",
                                fontWeight: "700",
                              }}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div style={containerStyle}>
                        <SliderInput
                          label="Espaçamento entre Itens"
                          value={s.style?.itemsGap ?? 20}
                          min={0}
                          max={80}
                          onChange={(v) => updateSectionStyle(s.id, "itemsGap", v)}
                        />
                      </div>
                      <div style={containerStyle}>
                        <SliderInput
                          label="Tamanho do Ícone"
                          value={s.style?.iconSize ?? 14}
                          min={8}
                          max={64}
                          onChange={(v) => updateSectionStyle(s.id, "iconSize", v)}
                        />
                      </div>
                    </div>
                  )}
                  {s.type !== "divided_services" && s.type !== "gallery" && s.type !== "bancos" && s.type !== "carrocel_imagens" && s.type !== "testimonials" && s.type !== "top_bar" && !(s.type === "header" && el.key === "heroItems") && (
                    <>
                      <div style={containerStyle}>
                        <label style={subLabelStyle}>Layout da Lista</label>
                        <div>
                          <label
                            style={{
                              display: "block",
                              fontSize: "11px",
                              color: "var(--editor-text-secondary)",
                              marginBottom: "8px",
                            }}
                          >
                            Colunas (Desktop)
                          </label>
                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns: "repeat(5, 1fr)",
                              gap: "6px",
                            }}
                          >
                            {(s.type === "faq"
                              ? ["auto", "1", "2"]
                              : ["auto", "1", "2", "3", "4"]
                            ).map((col) => (
                              <button
                                key={col}
                                onClick={() =>
                                  updateSectionData(s.id, "columns", col)
                                }
                                style={{
                                  padding: "8px 4px",
                                  fontSize: "11px",
                                  borderRadius: "5px",
                                  border: "1px solid var(--editor-border)",
                                  background:
                                    (s.data.columns || "auto") === col
                                      ? "var(--primary-color)"
                                      : "var(--editor-bg-primary)",
                                  color:
                                    (s.data.columns || "auto") === col
                                      ? "white"
                                      : "#64748b",
                                  cursor: "pointer",
                                  fontWeight: "700",
                                }}
                              >
                                {col === "auto" ? "Auto" : col}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {s.type === "gallery" && (
                    <>
                      <div style={containerStyle}>
                        <label style={subLabelStyle}>Layout da Galeria</label>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "16px",
                          }}
                        >
                          <div>
                            <label
                              style={{
                                display: "block",
                                fontSize: "11px",
                                color: "var(--editor-text-secondary)",
                                marginBottom: "8px",
                              }}
                            >
                              Colunas (Desktop)
                            </label>
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(4, 1fr)",
                                gap: "6px",
                              }}
                            >
                              {[1, 2, 3, 4].map((col) => (
                                <button
                                  key={col}
                                  onClick={() =>
                                    updateSectionData(s.id, "columns", col)
                                  }
                                  style={{
                                    padding: "8px 4px",
                                    fontSize: "11px",
                                    borderRadius: "5px",
                                    border: "1px solid var(--editor-border)",
                                    background:
                                      (s.data.columns || 3) === col
                                        ? "var(--primary-color)"
                                        : "var(--editor-bg-primary)",
                                    color:
                                      (s.data.columns || 3) === col
                                        ? "white"
                                        : "#64748b",
                                    cursor: "pointer",
                                    fontWeight: "700",
                                  }}
                                >
                                  {col}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div
                            style={{
                              paddingTop: "16px",
                              borderTop: "1px solid var(--editor-border)",
                            }}
                          >
                            <SliderInput
                              label="Arredondamento das Imagens"
                              value={s.style?.galleryRadius ?? 8}
                              min={0}
                              max={100}
                              onChange={(v) =>
                                updateSectionStyle(s.id, "galleryRadius", v)
                              }
                            />
                          </div>

                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "12px",
                              paddingTop: "16px",
                              borderTop: "1px solid var(--editor-border)",
                            }}
                          >
                            <SliderInput
                              label="Largura da Borda"
                              value={s.style?.galleryBorderWidth ?? 0}
                              min={0}
                              max={20}
                              onChange={(v) =>
                                updateSectionStyle(s.id, "galleryBorderWidth", v)
                              }
                            />
                            <ColorInput
                              presets={projectColors}
                              label="Cor da Borda"
                              value={
                                s.style?.galleryBorderColor || "transparent"
                              }
                              onChange={(v) =>
                                updateSectionStyle(s.id, "galleryBorderColor", v)
                              }
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {(s.type === "bancos" || s.type === "carrocel_imagens") && (
                    <>
                      <div style={containerStyle}>
                        <label style={subLabelStyle}>Layout do Carrossel</label>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "16px",
                          }}
                        >
                          <SliderInput
                            label="Altura do Logo (px)"
                            value={s.style?.imageHeight ?? 60}
                            min={20}
                            max={200}
                            onChange={(v) =>
                              updateSectionStyle(s.id, "imageHeight", v)
                            }
                          />

                          <SliderInput
                            label="Largura do Logo (px)"
                            value={s.style?.imageWidth ?? 140}
                            min={40}
                            max={300}
                            onChange={(v) =>
                              updateSectionStyle(s.id, "imageWidth", v)
                            }
                          />

                          <SliderInput
                            label="Arredondamento das Imagens (px)"
                            value={s.style?.galleryRadius ?? 8}
                            min={0}
                            max={50}
                            onChange={(v) =>
                              updateSectionStyle(s.id, "galleryRadius", v)
                            }
                          />

                          <SliderInput
                            label="Velocidade da Animação (s)"
                            value={s.style?.carouselSpeed ?? 20}
                            min={5}
                            max={120}
                            onChange={(v) =>
                              updateSectionStyle(s.id, "carouselSpeed", v)
                            }
                          />
                        </div>
                      </div>

                      <div style={containerStyle}>
                        <label style={subLabelStyle}>Fundo e Bordas do Item</label>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "16px",
                          }}
                        >
                          <ColorInput
                            presets={projectColors}
                            label="Cor de Fundo"
                            value={s.style?.logoBg || "#f8fafc"}
                            onChange={(v) =>
                              updateSectionStyle(s.id, "logoBg", v)
                            }
                          />

                          <SliderInput
                            label="Espessura da Borda (px)"
                            value={s.style?.logoBorderWidth ?? 1}
                            min={0}
                            max={10}
                            onChange={(v) =>
                              updateSectionStyle(s.id, "logoBorderWidth", v)
                            }
                          />

                          <ColorInput
                            presets={projectColors}
                            label="Cor da Borda"
                            value={s.style?.logoBorderColor || "#e2e8f0"}
                            onChange={(v) =>
                              updateSectionStyle(s.id, "logoBorderColor", v)
                            }
                          />
                        </div>
                      </div>
                    </>
                  )}
                  {(s.type === "header" || s.type === "contact_form") && el.key === "heroItems" && (
                    <div style={containerStyle}>
                      <SliderInput
                        label="Espaçamento entre Itens"
                        value={s.style?.heroItemsGap ?? 14}
                        min={0}
                        max={60}
                        onChange={(v) => updateSectionStyle(s.id, "heroItemsGap", v)}
                      />
                    </div>
                  )}
                  {s.type === "faq" && (
                    <div style={containerStyle}>
                      <SliderInput
                        label="Espaçamento entre Itens"
                        value={s.style?.itemsGap ?? 16}
                        min={0}
                        max={60}
                        onChange={(v) => updateSectionStyle(s.id, "itemsGap", v)}
                      />
                    </div>
                  )}
            </div>
          )}

              {s.type === "faq" && el.key === "items" && (
                <>
                  <div style={containerStyle}>
                    <label
                      style={subLabelStyle}
                    >
                      Configurações da Seta
                    </label>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "12px",
                      }}
                    >
                      <label
                        style={{
                          display: "block",
                          fontSize: "11px",
                          color: "var(--editor-text-secondary)",
                        }}
                      >
                        Ícone da Seta (Global)
                      </label>
                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          alignItems: "center",
                        }}
                      >
                        <button
                          onClick={() => {
                            setIconPickingTarget({
                              sectionId: s.id,
                              cardIndex: -1,
                              dataKey: "cardIcon",
                            });
                            setShowIconPicker(true);
                          }}
                          style={{
                            flex: 1,
                            padding: "12px",
                            background: "var(--editor-bg-secondary)",
                            border: "1px solid var(--editor-border)",
                            borderRadius: "5px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                          }}
                        >
                          {LucideIcons[s.style?.cardIcon || "ChevronDown"] ? (
                            React.createElement(
                              LucideIcons[s.style?.cardIcon || "ChevronDown"],
                              {
                                size: 20,
                                color:
                                  s.style?.cardIconColor ||
                                  "var(--primary-color)",
                              },
                            )
                          ) : (
                            <LucideIcons.ChevronDown size={20} />
                          )}
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: "700",
                              color: "var(--primary-color)",
                            }}
                          >
                            MUDAR
                          </span>
                        </button>
                        <ColorInput
                          presets={projectColors}
                          label=""
                          value={s.style?.cardIconColor || "var(--editor-text-secondary)"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardIconColor", v)
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div style={containerStyle}>
                    <label
                      style={subLabelStyle}
                    >
                      Fundo e Bordas do Card
                    </label>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "20px",
                      }}
                    >
                      <ColorInput
                        presets={projectColors}
                        label="Cor de Fundo"
                        value={s.style?.cardBg || "#ffffff"}
                        onChange={(v) => updateSectionStyle(s.id, "cardBg", v)}
                        showOpacity={false}
                      />
                      <SliderInput
                        label="Opacidade do Fundo"
                        value={s.style?.cardOpacity ?? 1}
                        min={0}
                        max={1}
                        step={0.1}
                        unit=""
                        onChange={(v) =>
                          updateSectionStyle(s.id, "cardOpacity", v)
                        }
                      />
                      <SliderInput
                        label="Arredondamento (Raio)"
                        value={s.style?.cardRadius ?? 8}
                        min={0}
                        max={100}
                        onChange={(v) =>
                          updateSectionStyle(s.id, "cardRadius", v)
                        }
                      />
                      <div
                        style={{
                          paddingTop: "10px",
                          borderTop: "1px solid var(--editor-border)",
                        }}
                      >
                        <SpacingInput
                          label="Espaçamento Interno"
                          value={s.style?.cardPadding || "24px"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardPadding", v)
                          }
                        />
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                          paddingTop: "10px",
                          borderTop: "1px solid var(--editor-border)",
                        }}
                      >
                        <SliderInput
                          label="Largura da Borda"
                          value={s.style?.cardBorderWidth ?? 0}
                          min={0}
                          max={10}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardBorderWidth", v)
                          }
                        />
                        <ColorInput
                          presets={projectColors}
                          label="Cor da Borda"
                          value={s.style?.cardBorderColor || "rgba(0,0,0,0.1)"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardBorderColor", v)
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div style={containerStyle}>
                    <label
                      style={subLabelStyle}
                    >
                      Tipografia
                    </label>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "24px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                        }}
                      >
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            color: "var(--editor-text-main)",
                            fontWeight: "700",
                            marginBottom: "4px",
                          }}
                        >
                          PERGUNTA
                        </label>
                        <FontFamilyInput
                          label="Fonte"
                          value={s.style?.cardTitleFont || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardTitleFont", v)
                          }
                        />
                        <FontWeightInput
                          label="Peso da Fonte"
                          value={s.style?.cardTitleWeight || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardTitleWeight", v)
                          }
                        />
                        <FontSizeInput
                          label="Tamanho"
                          value={s.style?.cardTitleSize || "20px"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardTitleSize", v)
                          }
                        />
                        <ColorInput
                          presets={projectColors}
                          label="Cor da Pergunta"
                          value={s.style?.cardTitleColor || "var(--editor-bg-primary)"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardTitleColor", v)
                          }
                        />
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                          paddingTop: "16px",
                          borderTop: "1px solid var(--editor-border)",
                        }}
                      >
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            color: "var(--editor-text-main)",
                            fontWeight: "700",
                            marginBottom: "4px",
                          }}
                        >
                          RESPOSTA
                        </label>
                        <FontFamilyInput
                          label="Fonte"
                          value={s.style?.cardBodyFont || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardBodyFont", v)
                          }
                        />
                        <FontWeightInput
                          label="Peso da Fonte"
                          value={s.style?.cardBodyWeight || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardBodyWeight", v)
                          }
                        />
                        <FontSizeInput
                          label="Tamanho"
                          value={s.style?.cardBodySize || "14px"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardBodySize", v)
                          }
                        />
                        <ColorInput
                          presets={projectColors}
                          label="Cor da Resposta"
                          value={s.style?.cardBodyColor || "#64748b"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardBodyColor", v)
                          }
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {s.type === "testimonials" && el.key === "testimonials" && (
                <>
                  <div style={containerStyle}>
                    <label
                      style={subLabelStyle}
                    >
                      Balão de Testemunho
                    </label>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "20px",
                      }}
                    >
                      <ColorInput
                        presets={projectColors}
                        label="Cor de Fundo do Balão"
                        value={s.style?.testiBubbleBg || "#ffffff"}
                        onChange={(v) =>
                          updateSectionStyle(s.id, "testiBubbleBg", v)
                        }
                      />
                      <SliderInput
                        label="Opacidade do Balão"
                        value={s.style?.testiBubbleOpacity ?? 1}
                        min={0}
                        max={1}
                        step={0.1}
                        unit=""
                        onChange={(v) =>
                          updateSectionStyle(s.id, "testiBubbleOpacity", v)
                        }
                      />
                      <ColorInput
                        presets={projectColors}
                        label="Cor da Linha Lateral"
                        value={s.style?.testiBubbleLineColor || "#0d9488"}
                        onChange={(v) =>
                          updateSectionStyle(s.id, "testiBubbleLineColor", v)
                        }
                      />
                      <ColorInput
                        presets={projectColors}
                        label="Cor da Borda da Foto"
                        value={s.style?.testiImgBorderColor || "#0d9488"}
                        onChange={(v) =>
                          updateSectionStyle(s.id, "testiImgBorderColor", v)
                        }
                      />
                      <ColorInput
                        presets={projectColors}
                        label="Cor dos Controles (Dots)"
                        value={s.style?.testiDotColor || "#0d9488"}
                        onChange={(v) =>
                          updateSectionStyle(s.id, "testiDotColor", v)
                        }
                      />
                      <div>
                        <SliderInput
                          label="Temporizador (Rotação Automática)"
                          value={s.style?.testiAutoplayInterval ?? 5}
                          min={2}
                          max={15}
                          step={1}
                          unit="s"
                          onChange={(v) =>
                            updateSectionStyle(s.id, "testiAutoplayInterval", v)
                          }
                        />
                        <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", margin: "6px 0 0" }}>
                          Só entra em ação quando houver mais de 3 depoimentos — as páginas trocam sozinhas nesse intervalo, tanto no editor quanto no site publicado.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div style={containerStyle}>
                    <label
                      style={subLabelStyle}
                    >
                      Tipografia dos Itens
                    </label>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "24px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                        }}
                      >
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            color: "var(--editor-text-main)",
                            fontWeight: "700",
                            marginBottom: "4px",
                          }}
                        >
                          TESTEMUNHO (CITAÇÃO)
                        </label>
                        <FontFamilyInput
                          label="Fonte"
                          value={s.style?.testiQuoteFont || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "testiQuoteFont", v)
                          }
                        />
                        <FontWeightInput
                          label="Peso"
                          value={s.style?.testiQuoteWeight || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "testiQuoteWeight", v)
                          }
                        />
                        <FontSizeInput
                          label="Tamanho"
                          value={s.style?.testiQuoteSize || "14px"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "testiQuoteSize", v)
                          }
                        />
                        <ColorInput
                          presets={projectColors}
                          label="Cor do Texto"
                          value={s.style?.testiQuoteColor || "#475569"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "testiQuoteColor", v)
                          }
                        />
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                          paddingTop: "16px",
                          borderTop: "1px solid var(--editor-border)",
                        }}
                      >
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            color: "var(--editor-text-main)",
                            fontWeight: "700",
                            marginBottom: "4px",
                          }}
                        >
                          NOME DO CLIENTE
                        </label>
                        <FontFamilyInput
                          label="Fonte"
                          value={s.style?.testiNameFont || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "testiNameFont", v)
                          }
                        />
                        <FontWeightInput
                          label="Peso"
                          value={s.style?.testiNameWeight || "600"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "testiNameWeight", v)
                          }
                        />
                        <FontSizeInput
                          label="Tamanho"
                          value={s.style?.testiNameSize || "15px"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "testiNameSize", v)
                          }
                        />
                        <ColorInput
                          presets={projectColors}
                          label="Cor do Nome"
                          value={s.style?.testiNameColor || "var(--editor-bg-primary)"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "testiNameColor", v)
                          }
                        />
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                          paddingTop: "16px",
                          borderTop: "1px solid var(--editor-border)",
                        }}
                      >
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            color: "var(--editor-text-main)",
                            fontWeight: "700",
                            marginBottom: "4px",
                          }}
                        >
                          CARGO / EMPRESA
                        </label>
                        <FontFamilyInput
                          label="Fonte"
                          value={s.style?.testiRoleFont || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "testiRoleFont", v)
                          }
                        />
                        <FontWeightInput
                          label="Peso"
                          value={s.style?.testiRoleWeight || "500"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "testiRoleWeight", v)
                          }
                        />
                        <FontSizeInput
                          label="Tamanho"
                          value={s.style?.testiRoleSize || "13px"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "testiRoleSize", v)
                          }
                        />
                        <ColorInput
                          presets={projectColors}
                          label="Cor do Cargo"
                          value={s.style?.testiRoleColor || "#0d9488"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "testiRoleColor", v)
                          }
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {s.type === "divided_services" && el.key === "cards" && (
                <>
                  <div style={containerStyle}>
                    <label
                      style={subLabelStyle}
                    >
                      Fundo e Bordas do Card
                    </label>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "20px",
                      }}
                    >
                      <ColorInput
                        presets={projectColors}
                        label="Cor de Fundo"
                        value={s.style?.cardBg || "#ffffff"}
                        onChange={(v) => updateSectionStyle(s.id, "cardBg", v)}
                        showOpacity={false}
                      />
                      <SliderInput
                        label="Opacidade do Fundo"
                        value={s.style?.cardOpacity ?? 1}
                        min={0}
                        max={1}
                        step={0.1}
                        unit=""
                        onChange={(v) =>
                          updateSectionStyle(s.id, "cardOpacity", v)
                        }
                      />
                      <SliderInput
                        label="Arredondamento (Raio)"
                        value={s.style?.cardRadius ?? 8}
                        min={0}
                        max={100}
                        onChange={(v) =>
                          updateSectionStyle(s.id, "cardRadius", v)
                        }
                      />

                      <div
                        style={{
                          paddingTop: "10px",
                          borderTop: "1px solid var(--editor-border)",
                        }}
                      >
                        <SpacingInput
                          label="Espaçamento Interno (Card)"
                          value={s.style?.cardPadding || "24px"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardPadding", v)
                          }
                        />
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                          paddingTop: "10px",
                          borderTop: "1px solid var(--editor-border)",
                        }}
                      >
                        <SliderInput
                          label="Largura da Borda"
                          value={s.style?.cardBorderWidth ?? 0}
                          min={0}
                          max={10}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardBorderWidth", v)
                          }
                        />
                        <ColorInput
                          presets={projectColors}
                          label="Cor da Borda"
                          value={s.style?.cardBorderColor || "rgba(0,0,0,0.1)"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardBorderColor", v)
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div style={containerStyle}>
                    <label
                      style={subLabelStyle}
                    >
                      Tipografia
                    </label>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "24px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                        }}
                      >
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            color: "var(--editor-text-main)",
                            fontWeight: "700",
                            marginBottom: "4px",
                          }}
                        >
                          TÍTULO
                        </label>
                        <FontFamilyInput
                          label="Fonte"
                          value={s.style?.cardTitleFont || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardTitleFont", v)
                          }
                        />
                        <FontWeightInput
                          label="Peso da Fonte"
                          value={s.style?.cardTitleWeight || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardTitleWeight", v)
                          }
                        />
                        <FontSizeInput
                          label="Tamanho"
                          value={s.style?.cardTitleSize || "24px"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardTitleSize", v)
                          }
                        />
                        <ColorInput
                          presets={projectColors}
                          label="Cor do Título"
                          value={s.style?.cardTitleColor || "#ffffff"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardTitleColor", v)
                          }
                        />
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                          paddingTop: "16px",
                          borderTop: "1px solid var(--editor-border)",
                        }}
                      >
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            color: "var(--editor-text-main)",
                            fontWeight: "700",
                            marginBottom: "4px",
                          }}
                        >
                          DESCRIÇÃO
                        </label>
                        <FontFamilyInput
                          label="Fonte"
                          value={s.style?.cardDescFont || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardDescFont", v)
                          }
                        />
                        <FontWeightInput
                          label="Peso da Fonte"
                          value={s.style?.cardDescWeight || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardDescWeight", v)
                          }
                        />
                        <FontSizeInput
                          label="Tamanho"
                          value={s.style?.cardDescSize || "16px"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardDescSize", v)
                          }
                        />
                        <ColorInput
                          presets={projectColors}
                          label="Cor da Descrição"
                          value={
                            s.style?.cardDescColor || "rgba(255,255,255,0.7)"
                          }
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardDescColor", v)
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div style={containerStyle}>
                    <label
                      style={subLabelStyle}
                    >
                      Opções Adicionais
                    </label>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "12px",
                      }}
                    >
                      <Toggle
                        label="Mostrar Números"
                        checked={s.style?.showNumbers !== false}
                        onChange={(v) =>
                          updateSectionStyle(s.id, "showNumbers", v)
                        }
                      />
                      {s.style?.showNumbers && (
                        <>
                          <ColorInput
                            presets={projectColors}
                            label="Cor dos Números"
                            value={s.style?.numberColor || "rgba(0,0,0,0.05)"}
                            onChange={(v) =>
                              updateSectionStyle(s.id, "numberColor", v)
                            }
                          />
                          <SliderInput
                            label="Opacidade dos Números"
                            value={s.style?.numberOpacity ?? 0.05}
                            min={0}
                            max={1}
                            step={0.05}
                            onChange={(v) =>
                              updateSectionStyle(s.id, "numberOpacity", v)
                            }
                          />
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}
              {s.type === "services" && el.key === "cards" && (
                <>
                  <div style={containerStyle}>
                    <label
                      style={subLabelStyle}
                    >
                      Fundo e Bordas do Card
                    </label>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "20px",
                      }}
                    >
                      <div>
                        <label
                          style={{
                            fontSize: "11px",
                            color: "var(--editor-text-secondary)",
                            display: "block",
                            marginBottom: "8px",
                          }}
                        >
                          Tipo de Fundo
                        </label>
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            background: "var(--editor-bg-primary)",
                            padding: "4px",
                            borderRadius: "5px",
                          }}
                        >
                          {["solid", "gradient"].map((type) => {
                            const isActive =
                              (s.style?.cardBgType || "solid") === type;
                            return (
                              <button
                                key={type}
                                onClick={() =>
                                  updateSectionStyle(s.id, "cardBgType", type)
                                }
                                style={{
                                  flex: 1,
                                  padding: "8px 4px",
                                  fontSize: "11px",
                                  borderRadius: "5px",
                                  cursor: "pointer",
                                  fontWeight: "700",
                                  border: "none",
                                  background: isActive
                                    ? "var(--primary-color)"
                                    : "transparent",
                                  color: isActive ? "#fff" : "#64748b",
                                }}
                              >
                                {type === "solid" ? "Sólido" : "Gradiente"}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {(s.style?.cardBgType || "solid") === "solid" ? (
                        <ColorInput
                          presets={projectColors}
                          label="Cor de Fundo"
                          value={s.style?.cardBg || "#ffffff"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardBg", v)
                          }
                          showOpacity={false}
                        />
                      ) : (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "12px",
                          }}
                        >
                          <ColorInput
                            presets={projectColors}
                            label="Cor 1"
                            value={
                              s.style?.cardGradientColors?.[0] || "#1e293b"
                            }
                            onChange={(v) =>
                              updateSectionStyle(s.id, "cardGradientColors", [
                                v,
                                s.style?.cardGradientColors?.[1] || "#000000",
                              ])
                            }
                          />
                          <ColorInput
                            presets={projectColors}
                            label="Cor 2"
                            value={
                              s.style?.cardGradientColors?.[1] || "#000000"
                            }
                            onChange={(v) =>
                              updateSectionStyle(s.id, "cardGradientColors", [
                                s.style?.cardGradientColors?.[0] || "#1e293b",
                                v,
                              ])
                            }
                          />
                          <div>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                marginBottom: "6px",
                              }}
                            >
                              <label
                                style={{
                                  fontSize: "11px",
                                  color: "var(--editor-text-secondary)",
                                }}
                              >
                                Ângulo
                              </label>
                              <span
                                style={{
                                  fontSize: "11px",
                                  fontWeight: "700",
                                  color: "var(--primary-color)",
                                }}
                              >
                                {parseInt(s.style?.cardGradientDirection) ||
                                  135}
                                °
                              </span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="360"
                              step="1"
                              value={
                                parseInt(s.style?.cardGradientDirection) ||
                                135
                              }
                              onChange={(e) =>
                                updateSectionStyle(
                                  s.id,
                                  "cardGradientDirection",
                                  e.target.value + "deg",
                                )
                              }
                              style={{
                                width: "100%",
                                accentColor: "var(--primary-color)",
                              }}
                            />
                          </div>
                        </div>
                      )}
                      <SliderInput
                        label="Opacidade do Fundo"
                        value={s.style?.cardOpacity ?? 1}
                        min={0}
                        max={1}
                        step={0.1}
                        unit=""
                        onChange={(v) =>
                          updateSectionStyle(s.id, "cardOpacity", v)
                        }
                      />
                      <SliderInput
                        label="Arredondamento (Raio)"
                        value={s.style?.cardRadius ?? 8}
                        min={0}
                        max={100}
                        onChange={(v) =>
                          updateSectionStyle(s.id, "cardRadius", v)
                        }
                      />

                      <div
                        style={{
                          paddingTop: "10px",
                          borderTop: "1px solid var(--editor-border)",
                        }}
                      >
                        <SpacingInput
                          label="Espaçamento Interno (Card)"
                          value={s.style?.cardPadding || "24px"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardPadding", v)
                          }
                        />
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                          paddingTop: "10px",
                          borderTop: "1px solid var(--editor-border)",
                        }}
                      >
                        <SliderInput
                          label="Largura da Borda"
                          value={s.style?.cardBorderWidth ?? 0}
                          min={0}
                          max={10}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardBorderWidth", v)
                          }
                        />
                        <ColorInput
                          presets={projectColors}
                          label="Cor da Borda"
                          value={s.style?.cardBorderColor || "rgba(0,0,0,0.1)"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardBorderColor", v)
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div style={containerStyle}>
                    <label
                      style={subLabelStyle}
                    >
                      Tipografia
                    </label>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "24px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                        }}
                      >
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            color: "var(--editor-text-main)",
                            fontWeight: "700",
                            marginBottom: "4px",
                          }}
                        >
                          TÍTULO
                        </label>
                        <FontFamilyInput
                          label="Fonte"
                          value={s.style?.cardTitleFont || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardTitleFont", v)
                          }
                        />
                        <FontWeightInput
                          label="Peso"
                          value={s.style?.cardTitleWeight || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardTitleWeight", v)
                          }
                        />
                        <FontSizeInput
                          label="Tamanho"
                          value={s.style?.cardTitleSize || "20px"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardTitleSize", v)
                          }
                        />
                        <ColorInput
                          presets={projectColors}
                          label="Cor do Título"
                          value={s.style?.cardTitleColor || "var(--editor-bg-primary)"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardTitleColor", v)
                          }
                        />
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                          paddingTop: "16px",
                          borderTop: "1px solid var(--editor-border)",
                        }}
                      >
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            color: "var(--editor-text-main)",
                            fontWeight: "700",
                            marginBottom: "4px",
                          }}
                        >
                          DESCRIÇÃO
                        </label>
                        <FontFamilyInput
                          label="Fonte"
                          value={s.style?.cardBodyFont || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardBodyFont", v)
                          }
                        />
                        <FontWeightInput
                          label="Peso"
                          value={s.style?.cardBodyWeight || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardBodyWeight", v)
                          }
                        />
                        <FontSizeInput
                          label="Tamanho"
                          value={s.style?.cardBodySize || "14px"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardBodySize", v)
                          }
                        />
                        <ColorInput
                          presets={projectColors}
                          label="Cor da Descrição"
                          value={s.style?.cardDescColor || "#64748b"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, "cardDescColor", v)
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div style={containerStyle}>
                    <label
                      style={subLabelStyle}
                    >
                      Estilo do Botão do Card
                    </label>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "16px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                        }}
                      >
                        <FontFamilyInput
                          label="Fonte"
                          value={s.style[`cardBtnFont`] || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, `cardBtnFont`, v)
                          }
                        />
                        <FontWeightInput
                          label="Peso"
                          value={s.style[`cardBtnWeight`] || ""}
                          onChange={(v) =>
                            updateSectionStyle(s.id, `cardBtnWeight`, v)
                          }
                        />
                      </div>

                      <FontSizeInput
                        label="Tamanho do Texto"
                        value={
                          getResponsiveValue(s.style, `cardBtnSize`) || "14px"
                        }
                        onChange={(v) =>
                          updateSectionStyle(s.id, `cardBtnSize`, v)
                        }
                        min={10}
                        max={60}
                        device={previewMode}
                      />
                      <FontSizeInput
                        label="Raio da Borda"
                        value={s.style[`cardBtnRadius`] || "8px"}
                        onChange={(v) =>
                          updateSectionStyle(s.id, `cardBtnRadius`, v)
                        }
                        min={0}
                        max={100}
                      />

                      <div
                        style={{
                          borderTop: "1px solid var(--editor-border)",
                          paddingTop: "16px",
                        }}
                      >
                        <label style={subLabelStyle}>Bordas e Cores</label>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "16px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "12px",
                              padding: "12px",
                              background: "var(--editor-bg-secondary)",
                              borderRadius: "5px",
                              border: "1px solid var(--editor-border)",
                            }}
                          >
                            <FontSizeInput
                              label="Espessura da Borda"
                              value={s.style[`cardBtnBorderWidth`] || "0px"}
                              onChange={(v) =>
                                updateSectionStyle(s.id, `cardBtnBorderWidth`, v)
                              }
                              min={0}
                              max={20}
                            />
                            <ColorInput
                              presets={projectColors}
                              label="Cor da Borda"
                              value={
                                s.style[`cardBtnBorderColor`] || "transparent"
                              }
                              onChange={(v) =>
                                updateSectionStyle(s.id, `cardBtnBorderColor`, v)
                              }
                            />
                          </div>

                          <ColorInput
                            presets={projectColors}
                            label="Cor do Texto"
                            value={s.style[`cardBtnTextColor`] || "#ffffff"}
                            onChange={(v) =>
                              updateSectionStyle(s.id, `cardBtnTextColor`, v)
                            }
                          />

                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "12px",
                            }}
                          >
                            <ColorInput
                              presets={projectColors}
                              label="Cor do Fundo"
                              value={
                                s.style[`cardBtnBgColor`] ||
                                "var(--primary-color)"
                              }
                              onChange={(v) =>
                                updateSectionStyle(s.id, `cardBtnBgColor`, v)
                              }
                              showOpacity={false}
                            />
                            <div>
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  marginBottom: "8px",
                                }}
                              >
                                <span
                                  style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}
                                >
                                  Opacidade do Fundo
                                </span>
                                <span
                                  style={{
                                    fontSize: "11px",
                                    fontWeight: "700",
                                    color: "var(--primary-color)",
                                  }}
                                >
                                  {Math.round(
                                    (s.style[`cardBtnBgOpacity`] ?? 1) * 100,
                                  )}
                                  %
                                </span>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.05"
                                value={s.style[`cardBtnBgOpacity`] ?? 1}
                                onChange={(e) =>
                                  updateSectionStyle(
                                    s.id,
                                    `cardBtnBgOpacity`,
                                    parseFloat(e.target.value),
                                  )
                                }
                                style={{
                                  width: "100%",
                                  accentColor: "var(--primary-color)",
                                  cursor: "pointer",
                                }}
                              />
                            </div>
                          </div>

                          <div
                            style={{
                              marginTop: "8px",
                              padding: "16px",
                              background: "var(--editor-bg-secondary)",
                              borderRadius: "5px",
                              border: "1px solid var(--editor-border)",
                            }}
                          >
                            <label
                              style={{
                                fontSize: "11px",
                                color: "var(--primary-color)",
                                fontWeight: "800",
                                marginBottom: "16px",
                                display: "block",
                                textTransform: "uppercase",
                                letterSpacing: "1px",
                              }}
                            >
                              Estado Hover
                            </label>
                            <div
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: "16px",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "12px",
                                  padding: "12px",
                                  background: "var(--editor-bg-primary)",
                                  borderRadius: "5px",
                                  border: "1px solid var(--editor-border)",
                                }}
                              >
                                <FontSizeInput
                                  label="Borda no Hover"
                                  value={
                                    s.style[`cardBtnHoverBorderWidth`] || "0px"
                                  }
                                  onChange={(v) =>
                                    updateSectionStyle(
                                      s.id,
                                      `cardBtnHoverBorderWidth`,
                                      v,
                                    )
                                  }
                                  min={0}
                                  max={20}
                                />
                                <ColorInput
                                  presets={projectColors}
                                  label="Cor da Borda Hover"
                                  value={
                                    s.style[`cardBtnHoverBorderColor`] ||
                                    "transparent"
                                  }
                                  onChange={(v) =>
                                    updateSectionStyle(
                                      s.id,
                                      `cardBtnHoverBorderColor`,
                                      v,
                                    )
                                  }
                                />
                              </div>

                              <ColorInput
                                presets={projectColors}
                                label="Texto no Hover"
                                value={
                                  s.style[`cardBtnHoverColor`] ||
                                  s.style[`cardBtnHoverTextColor`] ||
                                  "#ffffff"
                                }
                                onChange={(v) =>
                                  updateSectionStyle(s.id, `cardBtnHoverColor`, v)
                                }
                              />

                              <div
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "12px",
                                }}
                              >
                                <ColorInput
                                  presets={projectColors}
                                  label="Fundo no Hover"
                                  value={
                                    s.style[`cardBtnHoverBgColor`] ||
                                    s.style[`cardBtnHoverBg`] ||
                                    "#0052cc"
                                  }
                                  onChange={(v) =>
                                    updateSectionStyle(
                                      s.id,
                                      `cardBtnHoverBgColor`,
                                      v,
                                    )
                                  }
                                  showOpacity={false}
                                />
                                <div>
                                  <div
                                    style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      marginBottom: "8px",
                                    }}
                                  >
                                    <span
                                      style={{
                                        fontSize: "11px",
                                        color: "var(--editor-text-secondary)",
                                      }}
                                    >
                                      Opacidade Hover
                                    </span>
                                    <span
                                      style={{
                                        fontSize: "11px",
                                        fontWeight: "700",
                                        color: "var(--primary-color)",
                                      }}
                                    >
                                      {Math.round(
                                        (s.style[`cardBtnHoverBgOpacity`] ??
                                          1) * 100,
                                      )}
                                      %
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.05"
                                    value={
                                      s.style[`cardBtnHoverBgOpacity`] ?? 1
                                    }
                                    onChange={(e) =>
                                      updateSectionStyle(
                                        s.id,
                                        `cardBtnHoverBgOpacity`,
                                        parseFloat(e.target.value),
                                      )
                                    }
                                    style={{
                                      width: "100%",
                                      accentColor: "var(--primary-color)",
                                      cursor: "pointer",
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <SpacingInput
                        label="Espaçamento Interno"
                        type={`cardBtnPadding`}
                        values={previewMode === "mobile" ? (s.style?.mobile || {}) : s.style}
                        device={previewMode}
                        onChange={(vals) => {
                          Object.entries(vals).forEach(([key, val]) => {
                            updateSectionStyle(s.id, key, val);
                          });
                        }}
                      />
                    </div>
                  </div>
                </>
              )}


          {el.type === "button" && s.type === "navbar" && (() => {
            const base = el.key.replace("Text", ""); // navBtn1Text → navBtn1
            return (
              <div style={containerStyle}>
                <label style={subLabelStyle}>Estilo do {el.label}</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <FontSizeInput label="Tamanho do Texto" value={getResponsiveValue(s.style, `${base}Size`) || "14px"} onChange={(v) => updateSectionStyle(s.id, `${base}Size`, v)} min={10} max={40} device={previewMode} />
                  <FontWeightInput label="Peso" value={getResponsiveValue(s.style, `${base}Weight`) || "600"} onChange={(v) => updateSectionStyle(s.id, `${base}Weight`, v)} device={previewMode} />
                  <FontSizeInput label="Raio da Borda" value={s.style[`${base}Radius`] || "8px"} onChange={(v) => updateSectionStyle(s.id, `${base}Radius`, v)} min={0} max={100} />
                  <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "16px" }}>
                    <label style={subLabelStyle}>Bordas e Cores</label>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <FontSizeInput label="Espessura da Borda" value={s.style[`${base}BorderWidth`] || "0px"} onChange={(v) => updateSectionStyle(s.id, `${base}BorderWidth`, v)} min={0} max={20} />
                      <ColorInput presets={projectColors} label="Cor da Borda" value={s.style[`${base}BorderColor`] || "transparent"} onChange={(v) => updateSectionStyle(s.id, `${base}BorderColor`, v)} />
                      <ColorInput presets={projectColors} label="Cor do Texto" value={s.style[`${base}TextColor`] || "#ffffff"} onChange={(v) => updateSectionStyle(s.id, `${base}TextColor`, v)} />
                      <ColorInput presets={projectColors} label="Cor do Fundo" value={s.style[`${base}BgColor`] || "var(--primary-color)"} onChange={(v) => updateSectionStyle(s.id, `${base}BgColor`, v)} />
                    </div>
                  </div>
                  <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "16px" }}>
                    <label style={subLabelStyle}>Estado Hover</label>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <ColorInput presets={projectColors} label="Cor de Fundo no Hover" value={s.style[`${base}HoverBgColor`] || ""} onChange={(v) => updateSectionStyle(s.id, `${base}HoverBgColor`, v)} />
                      <ColorInput presets={projectColors} label="Cor do Texto no Hover" value={s.style[`${base}HoverTextColor`] || ""} onChange={(v) => updateSectionStyle(s.id, `${base}HoverTextColor`, v)} />
                      <ColorInput presets={projectColors} label="Cor da Borda no Hover" value={s.style[`${base}HoverBorderColor`] || ""} onChange={(v) => updateSectionStyle(s.id, `${base}HoverBorderColor`, v)} />
                    </div>
                  </div>
                  <SpacingInput label="Espaçamento Interno" type={`${base}Padding`} values={previewMode === "mobile" ? (s.style?.mobile || {}) : s.style} device={previewMode} onChange={(vals) => { Object.entries(vals).forEach(([k, v]) => updateSectionStyle(s.id, k, v)); }} />
                </div>
              </div>
            );
          })()}

          {el.type === "button" && s.type !== "navbar" && (
            <div style={containerStyle}>
              <label style={subLabelStyle}>Estilo do Botão</label>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <FontFamilyInput
                    label="Fonte"
                    value={s.style[`${el.key}Font`] || ""}
                    onChange={(v) =>
                      updateSectionStyle(s.id, `${el.key}Font`, v)
                    }
                  />
                  <FontWeightInput
                    label="Peso"
                    value={s.style[`${el.key}Weight`] || ""}
                    onChange={(v) =>
                      updateSectionStyle(s.id, `${el.key}Weight`, v)
                    }
                  />
                </div>

                <FontSizeInput
                  label="Tamanho do Texto"
                  value={getResponsiveValue(s.style, `${el.key}Size`) || "15px"}
                  onChange={(v) => updateSectionStyle(s.id, `${el.key}Size`, v)}
                  min={10}
                  max={60}
                  device={previewMode}
                />
                <FontSizeInput
                  label="Raio da Borda"
                  value={getResponsiveValue(s.style, `${el.key}Radius`) || "8px"}
                  onChange={(v) =>
                    updateSectionStyle(s.id, `${el.key}Radius`, v)
                  }
                  min={0}
                  max={100}
                  device={previewMode}
                />

                <div
                  style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "16px" }}
                >
                  <label style={subLabelStyle}>Bordas e Cores</label>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "16px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "12px",
                        padding: "12px",
                        background: "var(--editor-bg-secondary)",
                        borderRadius: "5px",
                        border: "1px solid var(--editor-border)",
                      }}
                    >
                      <FontSizeInput
                        label="Espessura da Borda"
                        value={getResponsiveValue(s.style, `${el.key}BorderWidth`) || "0px"}
                        onChange={(v) =>
                          updateSectionStyle(s.id, `${el.key}BorderWidth`, v)
                        }
                        min={0}
                        max={20}
                        device={previewMode}
                      />
                      <ColorInput
                        presets={projectColors}
                        label="Cor da Borda"
                        value={getResponsiveValue(s.style, `${el.key}BorderColor`) || "transparent"}
                        onChange={(v) =>
                          updateSectionStyle(s.id, `${el.key}BorderColor`, v)
                        }
                        device={previewMode}
                      />
                    </div>

                    <ColorInput
                      presets={projectColors}
                      label="Cor do Texto"
                      value={getResponsiveValue(s.style, `${el.key}TextColor`) || "#ffffff"}
                      onChange={(v) =>
                        updateSectionStyle(s.id, `${el.key}TextColor`, v)
                      }
                      device={previewMode}
                    />

                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "12px",
                      }}
                    >
                      <ColorInput
                        presets={projectColors}
                        label="Cor do Fundo"
                        value={
                          getResponsiveValue(s.style, `${el.key}BgColor`) || (s.type === 'header' ? '#000000' : 'var(--primary-color)')
                        }
                        onChange={(v) =>
                          updateSectionStyle(s.id, `${el.key}BgColor`, v)
                        }
                        device={previewMode}
                        // A opacidade já tem o slider dedicado logo abaixo (grava em
                        // "...BgOpacity", separado da cor) — manter a do ColorInput também
                        // ligada duplicava o controle (dois "Opacidade" na tela) e, pior, o
                        // render ignora o slider de baixo quando a cor já vem em rgba().
                        showOpacity={false}
                      />
                      <div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            marginBottom: "8px",
                          }}
                        >
                          <span style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>
                            Opacidade do Fundo
                          </span>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: "700",
                              color: "var(--primary-color)",
                            }}
                          >
                            {Math.round(
                              (getResponsiveValue(s.style, `${el.key}BgOpacity`) ?? 1) * 100,
                            )}
                            %
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.05"
                          value={getResponsiveValue(s.style, `${el.key}BgOpacity`) ?? 1}
                          onChange={(e) =>
                            updateSectionStyle(
                              s.id,
                              `${el.key}BgOpacity`,
                              parseFloat(e.target.value),
                            )
                          }
                          style={{
                            width: "100%",
                            accentColor: "var(--primary-color)",
                            cursor: "pointer",
                          }}
                        />
                      </div>
                    </div>

                    <div
                      style={{
                        marginTop: "8px",
                        padding: "16px",
                        background: "var(--editor-bg-secondary)",
                        borderRadius: "5px",
                        border: "1px solid var(--editor-border)",
                      }}
                    >
                      <label
                        style={{
                          fontSize: "11px",
                          color: "var(--primary-color)",
                          fontWeight: "800",
                          marginBottom: "16px",
                          display: "block",
                          textTransform: "uppercase",
                          letterSpacing: "1px",
                        }}
                      >
                        Estado Hover
                      </label>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "16px",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "12px",
                            padding: "12px",
                            background: "var(--editor-bg-primary)",
                            borderRadius: "5px",
                            border: "1px solid var(--editor-border)",
                          }}
                        >
                          <FontSizeInput
                            label="Borda no Hover"
                            value={
                              s.style[`${el.key}HoverBorderWidth`] || "0px"
                            }
                            onChange={(v) =>
                              updateSectionStyle(
                                s.id,
                                `${el.key}HoverBorderWidth`,
                                v,
                              )
                            }
                            min={0}
                            max={20}
                          />
                          <ColorInput
                            presets={projectColors}
                            label="Cor da Borda Hover"
                            value={
                              s.style[`${el.key}HoverBorderColor`] ||
                              "transparent"
                            }
                            onChange={(v) =>
                              updateSectionStyle(
                                s.id,
                                `${el.key}HoverBorderColor`,
                                v,
                              )
                            }
                          />
                        </div>

                        <ColorInput
                          presets={projectColors}
                          label="Texto no Hover"
                          value={s.style[`${el.key}HoverColor`] || "#ffffff"}
                          onChange={(v) =>
                            updateSectionStyle(s.id, `${el.key}HoverColor`, v)
                          }
                        />

                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "12px",
                          }}
                        >
                          <ColorInput
                            presets={projectColors}
                            label="Fundo no Hover"
                            value={
                              s.style[`${el.key}HoverBgColor`] || (s.type === 'header' ? '#333333' : '#0052cc')
                            }
                            onChange={(v) =>
                              updateSectionStyle(
                                s.id,
                                `${el.key}HoverBgColor`,
                                v,
                              )
                            }
                            // A opacidade já tem o slider dedicado logo abaixo (grava em
                            // "...HoverBgOpacity", separado da cor) — manter a do ColorInput
                            // também ligada duplicava o controle e, pior, o render ignora o
                            // slider de baixo quando a cor já vem em rgba().
                            showOpacity={false}
                          />
                          <div>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                marginBottom: "8px",
                              }}
                            >
                              <span
                                style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}
                              >
                                Opacidade Hover
                              </span>
                              <span
                                style={{
                                  fontSize: "11px",
                                  fontWeight: "700",
                                  color: "var(--primary-color)",
                                }}
                              >
                                {Math.round(
                                  (s.style[`${el.key}HoverBgOpacity`] ?? 1) *
                                    100,
                                )}
                                %
                              </span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="1"
                              step="0.05"
                              value={s.style[`${el.key}HoverBgOpacity`] ?? 1}
                              onChange={(e) =>
                                updateSectionStyle(
                                  s.id,
                                  `${el.key}HoverBgOpacity`,
                                  parseFloat(e.target.value),
                                )
                              }
                              style={{
                                width: "100%",
                                accentColor: "var(--primary-color)",
                                cursor: "pointer",
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <SpacingInput
                  label="Espaçamento Interno"
                  type={`${el.key}Padding`}
                  values={previewMode === "mobile" ? (s.style?.mobile || {}) : s.style}
                  device={previewMode}
                  onChange={(vals) => {
                    Object.entries(vals).forEach(([key, val]) => {
                      updateSectionStyle(s.id, key, val);
                    });
                  }}
                />
              </div>
            </div>
      )}

          {el.type === "media" && (s.type === "navbar" || s.type === "store_header") && (
            <div style={containerStyle}>
              <label style={subLabelStyle}>
                {(s.data.logoType || "image") === "image" ? "Tamanho do Logotipo" : "Tipografia do Logo Texto"}
              </label>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>

                {/* Imagem: altura */}
                {(s.data.logoType || "image") === "image" && (
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                      <label style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>Altura máxima</label>
                      <span style={{ fontSize: "12px", fontWeight: "800", color: "var(--primary-color)" }}>{getResponsiveValue(s.style, "logoMaxHeight") || 40}px</span>
                    </div>
                    <input
                      type="range" min="20" max="300" step="2"
                      value={getResponsiveValue(s.style, "logoMaxHeight") || 40}
                      onChange={(e) => updateSectionStyle(s.id, "logoMaxHeight", Number(e.target.value))}
                      style={{ width: "100%", accentColor: "var(--primary-color)" }}
                    />
                  </div>
                )}

                {/* Texto: tipografia + sombra */}
                {s.data.logoType === "text" && (
                  <>
                    <FontSizeInput label="Tamanho" value={getResponsiveValue(s.style, "logoTextSize") || "24px"} onChange={(v) => updateSectionStyle(s.id, "logoTextSize", v)} min={12} max={120} device={previewMode} />
                    <FontFamilyInput label="Fonte" value={getResponsiveValue(s.style, "logoTextFont") || ""} onChange={(v) => updateSectionStyle(s.id, "logoTextFont", v)} device={previewMode} />
                    <FontWeightInput label="Peso" value={getResponsiveValue(s.style, "logoTextWeight") || "700"} onChange={(v) => updateSectionStyle(s.id, "logoTextWeight", v)} device={previewMode} />
                    <ColorInput presets={projectColors} label="Cor do Texto" value={getResponsiveValue(s.style, "logoTextColor") || "#1e293b"} onChange={(v) => updateSectionStyle(s.id, "logoTextColor", v)} device={previewMode} />
                    <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "12px" }}>
                      <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "var(--editor-text-secondary)", marginBottom: "10px" }}>Sombra do Texto</label>
                      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                        <ColorInput presets={projectColors} label="Cor da Sombra" value={getResponsiveValue(s.style, "logoTextShadowColor") || "rgba(0,0,0,0)"} onChange={(v) => updateSectionStyle(s.id, "logoTextShadowColor", v)} device={previewMode} />
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                            <label style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>Desfoque da Sombra</label>
                            <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--primary-color)" }}>{getResponsiveValue(s.style, "logoTextShadowBlur") || 0}px</span>
                          </div>
                          <input type="range" min="0" max="20" step="1" value={getResponsiveValue(s.style, "logoTextShadowBlur") || 0} onChange={(e) => updateSectionStyle(s.id, "logoTextShadowBlur", Number(e.target.value))} style={{ width: "100%", accentColor: "var(--primary-color)" }} />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {el.type === "store-search" && (
            <div style={containerStyle}>
              <label style={subLabelStyle}>Input de Pesquisa</label>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <ColorInput presets={projectColors} label="Cor de Fundo" value={s.style.searchBgColor || "#f8fafc"} onChange={(v) => updateSectionStyle(s.id, "searchBgColor", v)} />
                <ColorInput presets={projectColors} label="Cor da Borda" value={s.style.searchBorderColor || "#e2e8f0"} onChange={(v) => updateSectionStyle(s.id, "searchBorderColor", v)} />
                <FontSizeInput label="Espessura da Borda" value={s.style.searchBorderWidth || "1px"} onChange={(v) => updateSectionStyle(s.id, "searchBorderWidth", v)} min={0} max={10} />
                <FontSizeInput label="Raio da Borda" value={s.style.searchBorderRadius || "8px"} onChange={(v) => updateSectionStyle(s.id, "searchBorderRadius", v)} min={0} max={50} />
                <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "12px" }}>
                  <ColorInput presets={projectColors} label="Cor do Texto Digitado" value={s.style.searchTextColor || "#1e293b"} onChange={(v) => updateSectionStyle(s.id, "searchTextColor", v)} />
                  <div style={{ marginTop: "12px" }}>
                    <ColorInput presets={projectColors} label="Cor do Placeholder" value={s.style.searchPlaceholderColor || "#94a3b8"} onChange={(v) => updateSectionStyle(s.id, "searchPlaceholderColor", v)} />
                  </div>
                  <div style={{ marginTop: "12px" }}>
                    <FontWeightInput label="Peso" value={s.style.searchFontWeight || "400"} onChange={(v) => updateSectionStyle(s.id, "searchFontWeight", v)} />
                  </div>
                  <div style={{ marginTop: "12px" }}>
                    <FontFamilyInput label="Fonte" value={s.style.searchFontFamily || ""} onChange={(v) => updateSectionStyle(s.id, "searchFontFamily", v)} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {el.type === "store-categories" && (
            <div style={containerStyle}>
              <label style={subLabelStyle}>Texto "Categorias"</label>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <ColorInput presets={projectColors} label="Cor do Texto" value={s.style.categoriesTextColor || "#1e293b"} onChange={(v) => updateSectionStyle(s.id, "categoriesTextColor", v)} />
                <FontWeightInput label="Peso" value={s.style.categoriesFontWeight || "600"} onChange={(v) => updateSectionStyle(s.id, "categoriesFontWeight", v)} />
                <FontFamilyInput label="Fonte" value={s.style.categoriesFontFamily || ""} onChange={(v) => updateSectionStyle(s.id, "categoriesFontFamily", v)} />
              </div>
            </div>
          )}

          {el.type === "store-auth" && (
            <div style={containerStyle}>
              <label style={subLabelStyle}>Bloco "Entrar / Cadastrar"</label>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <ColorInput presets={projectColors} label="Cor do Ícone (fundo)" value={s.style.authIconColor || "var(--primary-color)"} onChange={(v) => updateSectionStyle(s.id, "authIconColor", v)} />
                <ColorInput presets={projectColors} label="Cor do Ícone (símbolo)" value={s.style.authIconTextColor || "#ffffff"} onChange={(v) => updateSectionStyle(s.id, "authIconTextColor", v)} />
                <ColorInput presets={projectColors} label='Cor de "Bem-vindo(a),"' value={s.style.authGreetingColor || "#64748b"} onChange={(v) => updateSectionStyle(s.id, "authGreetingColor", v)} />
                <ColorInput presets={projectColors} label='Cor de "Cadastrar ou Entrar"' value={s.style.authTextColor || "#1e293b"} onChange={(v) => updateSectionStyle(s.id, "authTextColor", v)} />
                <FontWeightInput label="Peso" value={s.style.authFontWeight || "700"} onChange={(v) => updateSectionStyle(s.id, "authFontWeight", v)} />
                <FontFamilyInput label="Fonte" value={s.style.authFontFamily || ""} onChange={(v) => updateSectionStyle(s.id, "authFontFamily", v)} />
              </div>
            </div>
          )}

          {el.type === "store-cart" && (
            <div style={containerStyle}>
              <label style={subLabelStyle}>Ícone da Cesta</label>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>Ícone</label>
                  <button
                    onClick={() => {
                      setIconPickingTarget({ sectionId: s.id, cardIndex: -1, dataKey: "cartIcon" });
                      setShowIconPicker(true);
                    }}
                    style={{ width: "100%", padding: "12px", background: "var(--editor-bg-secondary)", border: "1px solid var(--editor-border)", borderRadius: "5px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
                  >
                    {LucideIcons[s.style?.cartIcon || "ShoppingBag"] ? (
                      React.createElement(LucideIcons[s.style?.cartIcon || "ShoppingBag"], { size: 20, color: s.style?.accentColor || "var(--primary-color)" })
                    ) : (
                      <LucideIcons.ShoppingBag size={20} />
                    )}
                    <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--primary-color)" }}>MUDAR</span>
                  </button>
                </div>
                <ColorInput presets={projectColors} label="Cor do Ícone" value={s.style.accentColor || "var(--primary-color)"} onChange={(v) => updateSectionStyle(s.id, "accentColor", v)} />
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                    <label style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>Tamanho do Ícone</label>
                    <span style={{ fontSize: "12px", fontWeight: "800", color: "var(--primary-color)" }}>{s.style.cartIconSize || 22}px</span>
                  </div>
                  <input
                    type="range" min="14" max="48" step="1"
                    value={s.style.cartIconSize || 22}
                    onChange={(e) => updateSectionStyle(s.id, "cartIconSize", Number(e.target.value))}
                    style={{ width: "100%", accentColor: "var(--primary-color)" }}
                  />
                </div>
              </div>
            </div>
          )}

          {el.type === "store-cep-check" && (
            <div style={containerStyle}>
              <label style={subLabelStyle}>Verificar CEP</label>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <ColorInput presets={projectColors} label="Cor do Texto" value={s.style.cepCheckTextColor || "#1e293b"} onChange={(v) => updateSectionStyle(s.id, "cepCheckTextColor", v)} />
                <FontWeightInput label="Peso" value={s.style.cepCheckFontWeight || "600"} onChange={(v) => updateSectionStyle(s.id, "cepCheckFontWeight", v)} />
              </div>
            </div>
          )}

          {el.type === "media" && s.type !== "navbar" && s.type !== "store_header" && (
            <div style={containerStyle}>
              <label style={subLabelStyle}>Estilo da Imagem / Mídia</label>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                <FontSizeInput
                  label="Raio da Borda"
                  value={
                    getResponsiveValue(s.style, "headerImageRadius") || "16px"
                  }
                  onChange={(v) =>
                    updateSectionStyle(s.id, "headerImageRadius", v)
                  }
                  min={0}
                  max={200}
                  device={previewMode}
                />
                <FontSizeInput
                  label="Rotacionar"
                  value={
                    (getResponsiveValue(s.style, "headerImageRotate") || 0) +
                    "°"
                  }
                  onChange={(v) =>
                    updateSectionStyle(s.id, "headerImageRotate", parseInt(v))
                  }
                  min={0}
                  max={360}
                  device={previewMode}
                  unit="°"
                />
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    padding: "12px",
                    background: "var(--editor-bg-secondary)",
                    borderRadius: "5px",
                    border: "1px solid var(--editor-border)",
                  }}
                >
                  <FontSizeInput
                    label="Espessura da Borda"
                    value={
                      (getResponsiveValue(s.style, "headerImageBorderWidth") ||
                        0) + "px"
                    }
                    onChange={(v) =>
                      updateSectionStyle(
                        s.id,
                        "headerImageBorderWidth",
                        parseInt(v),
                      )
                    }
                    min={0}
                    max={20}
                    device={previewMode}
                  />
                  <ColorInput
                    presets={projectColors}
                    label="Cor da Borda"
                    value={
                      getResponsiveValue(s.style, "headerImageBorderColor") ||
                      "transparent"
                    }
                    onChange={(v) =>
                      updateSectionStyle(s.id, "headerImageBorderColor", v)
                    }
                    device={previewMode}
                  />
                </div>
                <Toggle
                  label="Sombra da Imagem"
                  checked={s.style?.showHeaderImageShadow !== false}
                  onChange={(v) =>
                    updateSectionStyle(s.id, "showHeaderImageShadow", v)
                  }
                />
              </div>
            </div>
          )}

          {el.type === "nav" && s.type === "navbar" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

              {/* Tipografia */}
              <div style={containerStyle}>
                <label style={subLabelStyle}>Tipografia</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <FontFamilyInput label="Fonte" value={getResponsiveValue(s.style, "menuFontFamily") || ""} onChange={(v) => updateSectionStyle(s.id, "menuFontFamily", v)} device={previewMode} />
                  <FontSizeInput label="Tamanho" value={getResponsiveValue(s.style, "menuFontSize") || "14px"} onChange={(v) => updateSectionStyle(s.id, "menuFontSize", v)} min={10} max={32} device={previewMode} />
                  <FontWeightInput label="Peso" value={getResponsiveValue(s.style, "menuFontWeight") || "500"} onChange={(v) => updateSectionStyle(s.id, "menuFontWeight", v)} device={previewMode} />
                  <div>
                    <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>Transformação</label>
                    <select
                      value={s.style.menuTextTransform || "none"}
                      onChange={(e) => updateSectionStyle(s.id, "menuTextTransform", e.target.value)}
                      style={{ width: "100%", padding: "8px 10px", fontSize: "13px", border: "1px solid var(--editor-border)", borderRadius: "5px", background: "var(--editor-bg-primary)", color: "var(--editor-text-main)", outline: "none" }}
                    >
                      <option value="none">Normal</option>
                      <option value="uppercase">MAIÚSCULAS</option>
                      <option value="lowercase">minúsculas</option>
                      <option value="capitalize">Capitalizado</option>
                    </select>
                  </div>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                      <label style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>Espaço entre letras</label>
                      <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--primary-color)" }}>{s.style.menuLetterSpacing || "0"}px</span>
                    </div>
                    <input type="range" min="0" max="10" step="0.5"
                      value={parseFloat(s.style.menuLetterSpacing) || 0}
                      onChange={(e) => updateSectionStyle(s.id, "menuLetterSpacing", `${e.target.value}px`)}
                      style={{ width: "100%", accentColor: "var(--primary-color)" }} />
                  </div>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                      <label style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>Espaço entre itens</label>
                      <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--primary-color)" }}>{s.style.menuGap || "24"}px</span>
                    </div>
                    <input type="range" min="4" max="80" step="2"
                      value={parseInt(s.style.menuGap) || 24}
                      onChange={(e) => updateSectionStyle(s.id, "menuGap", `${e.target.value}px`)}
                      style={{ width: "100%", accentColor: "var(--primary-color)" }} />
                  </div>
                </div>
              </div>

              {/* Cores */}
              <div style={containerStyle}>
                <label style={subLabelStyle}>Cores dos Itens</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <ColorInput presets={projectColors} label="Cor do Texto" value={s.style.menuTextColor || "#1e293b"} onChange={(v) => updateSectionStyle(s.id, "menuTextColor", v)} />
                  <ColorInput presets={projectColors} label="Cor Hover" value={s.style.menuHoverColor || "#385090"} onChange={(v) => updateSectionStyle(s.id, "menuHoverColor", v)} />
                  <ColorInput presets={projectColors} label="Cor Ativo/Selecionado" value={s.style.menuSelectedColor || "#385090"} onChange={(v) => updateSectionStyle(s.id, "menuSelectedColor", v)} />
                  <ColorInput presets={projectColors} label="Fundo Normal" value={s.style.menuBgColor || "transparent"} onChange={(v) => updateSectionStyle(s.id, "menuBgColor", v)} />
                  <ColorInput presets={projectColors} label="Fundo Hover" value={s.style.menuHoverBgColor || "transparent"} onChange={(v) => updateSectionStyle(s.id, "menuHoverBgColor", v)} />
                  <ColorInput presets={projectColors} label="Fundo Ativo" value={s.style.menuSelectedBgColor || "transparent"} onChange={(v) => updateSectionStyle(s.id, "menuSelectedBgColor", v)} />
                </div>
              </div>

              {/* Efeito Hover */}
              <div style={containerStyle}>
                <label style={subLabelStyle}>Efeito Hover</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>Tipo de Efeito</label>
                    <select
                      value={s.style.menuHoverEffect || "none"}
                      onChange={(e) => updateSectionStyle(s.id, "menuHoverEffect", e.target.value)}
                      style={{ width: "100%", padding: "8px 10px", fontSize: "13px", border: "1px solid var(--editor-border)", borderRadius: "5px", background: "var(--editor-bg-primary)", color: "var(--editor-text-main)", outline: "none" }}
                    >
                      <option value="none">Nenhum</option>
                      <option value="underline">Sublinhado</option>
                      <option value="background">Fundo colorido</option>
                      <option value="scale">Ampliar</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Estilo do Item */}
              <div style={containerStyle}>
                <label style={subLabelStyle}>Estilo do Item</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <FontSizeInput label="Raio da Borda" value={s.style.menuItemRadius || "8px"} onChange={(v) => updateSectionStyle(s.id, "menuItemRadius", v)} min={0} max={50} />
                  <FontSizeInput label="Espessura da Borda" value={s.style.menuItemBorderWidth || "0px"} onChange={(v) => updateSectionStyle(s.id, "menuItemBorderWidth", v)} min={0} max={10} />
                  <ColorInput presets={projectColors} label="Cor da Borda" value={s.style.menuItemBorderColor || "transparent"} onChange={(v) => updateSectionStyle(s.id, "menuItemBorderColor", v)} />
                  <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "12px" }}>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "var(--editor-text-secondary)", marginBottom: "8px" }}>Espaçamento Interno do Item</label>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      {[["Top", "menuItemPaddingTop"], ["Bottom", "menuItemPaddingBottom"], ["Left", "menuItemPaddingLeft"], ["Right", "menuItemPaddingRight"]].map(([lbl, key]) => (
                        <div key={key}>
                          <label style={{ fontSize: "10px", color: "var(--editor-text-secondary)", display: "block", marginBottom: "4px" }}>{lbl}</label>
                          <input type="number" min="0" max="40"
                            value={parseInt(s.style[key]) || (key.includes("Top") || key.includes("Bottom") ? 6 : 12)}
                            onChange={(e) => updateSectionStyle(s.id, key, e.target.value)}
                            style={{ width: "100%", padding: "6px 8px", fontSize: "12px", border: "1px solid var(--editor-border)", borderRadius: "5px", background: "var(--editor-bg-primary)", color: "var(--editor-text-main)", outline: "none" }} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Submenu */}
              <div style={containerStyle}>
                <label style={subLabelStyle}>Submenu (Dropdown)</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <ColorInput presets={projectColors} label="Fundo do Submenu" value={s.style.subMenuBg || "#ffffff"} onChange={(v) => updateSectionStyle(s.id, "subMenuBg", v)} />
                  <ColorInput presets={projectColors} label="Cor do Texto" value={s.style.subMenuTextColor || "#1e293b"} onChange={(v) => updateSectionStyle(s.id, "subMenuTextColor", v)} />
                  <ColorInput presets={projectColors} label="Fundo Hover" value={s.style.subMenuHoverBg || "#f1f5f9"} onChange={(v) => updateSectionStyle(s.id, "subMenuHoverBg", v)} />
                  <ColorInput presets={projectColors} label="Texto Hover" value={s.style.subMenuHoverTextColor || "#385090"} onChange={(v) => updateSectionStyle(s.id, "subMenuHoverTextColor", v)} />
                  <FontSizeInput label="Raio da Borda" value={s.style.subMenuBorderRadius || "8px"} onChange={(v) => updateSectionStyle(s.id, "subMenuBorderRadius", v)} min={0} max={24} />
                  <FontSizeInput label="Espessura da Borda" value={s.style.subMenuBorderWidth || "1px"} onChange={(v) => updateSectionStyle(s.id, "subMenuBorderWidth", v)} min={0} max={8} />
                  <ColorInput presets={projectColors} label="Cor da Borda" value={s.style.subMenuBorderColor || "#e2e8f0"} onChange={(v) => updateSectionStyle(s.id, "subMenuBorderColor", v)} />
                </div>
              </div>

              {/* Menu Mobile (Hamburguer) */}
              {(() => {
                // Fallback para valores que ficaram salvos em style.mobile.* em sessões
                // anteriores (quando esses campos eram tratados como responsivos) — assim
                // o painel continua mostrando o que já foi configurado, mesmo antes de o
                // usuário tocar em cada controle de novo.
                const hbMob = s.style.mobile || {};
                const hbIcon = s.style.hamburgerIcon || hbMob.hamburgerIcon || "";
                const hbColor = s.style.hamburgerColor || hbMob.hamburgerColor || "#1e293b";
                const hbSize = s.style.hamburgerSize || hbMob.hamburgerSize || 24;
                const hbBgColor = s.style.hamburgerBgColor || hbMob.hamburgerBgColor || "";
                const hbBorderWidth = s.style.hamburgerBorderWidth || hbMob.hamburgerBorderWidth || "0px";
                const hbBorderColor = s.style.hamburgerBorderColor || hbMob.hamburgerBorderColor || "transparent";
                const hbRadius = s.style.hamburgerRadius || hbMob.hamburgerRadius || "0px";
                const hbMenuBg = s.style.mobileMenuBg || hbMob.mobileMenuBg || "#ffffff";
                const hbMenuText = s.style.mobileMenuTextColor || hbMob.mobileMenuTextColor || "#1e293b";
                return (
              <div style={containerStyle}>
                <label style={subLabelStyle}>Menu Mobile (Hamburguer)</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>Ícone</label>
                    <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                      <button
                        onClick={() => {
                          setIconPickingTarget({ sectionId: s.id, cardIndex: -1, dataKey: "hamburgerIcon" });
                          setShowIconPicker(true);
                        }}
                        style={{
                          flex: 1,
                          padding: "12px",
                          background: "var(--editor-bg-secondary)",
                          border: "1px solid var(--editor-border)",
                          borderRadius: "5px",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                        }}
                      >
                        {hbIcon && LucideIcons[hbIcon] ? (
                          React.createElement(LucideIcons[hbIcon], {
                            size: 20,
                            color: hbColor,
                          })
                        ) : (
                          <LucideIcons.Menu size={20} color={hbColor} />
                        )}
                        <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--editor-text-main)" }}>
                          {hbIcon || "Padrão (3 barras)"}
                        </span>
                      </button>
                      {hbIcon && (
                        <button
                          onClick={() => updateSectionStyle(s.id, "hamburgerIcon", "")}
                          title="Voltar ao ícone padrão"
                          style={{ padding: "10px", background: "var(--editor-bg-secondary)", border: "1px solid var(--editor-border)", borderRadius: "5px", cursor: "pointer", color: "#ef4444" }}
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                  <ColorInput presets={projectColors} label="Cor do Ícone Hamburguer" value={hbColor} onChange={(v) => updateSectionStyle(s.id, "hamburgerColor", v)} />
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                      <label style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>Tamanho do Ícone</label>
                      <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--primary-color)" }}>{hbSize}px</span>
                    </div>
                    <input type="range" min="16" max="48" step="2"
                      value={hbSize}
                      onChange={(e) => updateSectionStyle(s.id, "hamburgerSize", Number(e.target.value))}
                      style={{ width: "100%", accentColor: "var(--primary-color)" }} />
                  </div>
                  <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "12px" }}>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", marginBottom: "10px" }}>Botão do Ícone</label>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <ColorInput presets={projectColors} label="Cor de Fundo" value={hbBgColor} onChange={(v) => updateSectionStyle(s.id, "hamburgerBgColor", v)} />
                      <FontSizeInput label="Espessura da Borda" value={hbBorderWidth} onChange={(v) => updateSectionStyle(s.id, "hamburgerBorderWidth", v)} min={0} max={20} />
                      <ColorInput presets={projectColors} label="Cor da Borda" value={hbBorderColor} onChange={(v) => updateSectionStyle(s.id, "hamburgerBorderColor", v)} />
                      <FontSizeInput label="Raio da Borda" value={hbRadius} onChange={(v) => updateSectionStyle(s.id, "hamburgerRadius", v)} min={0} max={100} />
                    </div>
                  </div>
                  <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "12px" }}>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", marginBottom: "10px" }}>Menu Aberto</label>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <ColorInput presets={projectColors} label="Fundo do Menu Mobile" value={hbMenuBg} onChange={(v) => updateSectionStyle(s.id, "mobileMenuBg", v)} />
                      <ColorInput presets={projectColors} label="Cor do Texto Mobile" value={hbMenuText} onChange={(v) => updateSectionStyle(s.id, "mobileMenuTextColor", v)} />
                    </div>
                  </div>
                </div>
              </div>
                );
              })()}

            </div>
          )}
        </div>
      );
    }

    // CONTENT TAB
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {el.type === "store-search" && (
          <div style={containerStyle}>
            <label style={subLabelStyle}>Barra de Pesquisa</label>
            <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>Texto de Placeholder</label>
            <input
              value={s.data.searchPlaceholder || ""}
              onChange={(e) => updateSectionData(s.id, "searchPlaceholder", e.target.value)}
              placeholder="O que você procura?"
              style={{ width: "100%", padding: "10px 12px", fontSize: "13px", border: "1px solid var(--editor-border)", borderRadius: "5px", outline: "none", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)", boxSizing: "border-box" }}
            />
          </div>
        )}

        {el.type === "store-categories" && (
          <div style={containerStyle}>
            <label style={subLabelStyle}>Categorias</label>
            <p style={{ fontSize: "12px", color: "var(--editor-text-secondary)", margin: 0 }}>
              Este elemento não possui opções de conteúdo. Use a aba "Avançado" para ocultá-lo.
            </p>
          </div>
        )}

        {el.type === "store-auth" && (
          <div style={containerStyle}>
            <label style={subLabelStyle}>Cadastrar / Entrar</label>
            <p style={{ fontSize: "12px", color: "var(--editor-text-secondary)", margin: 0 }}>
              Este elemento não possui opções de conteúdo. Use a aba "Avançado" para ocultá-lo.
            </p>
          </div>
        )}

        {el.type === "store-cart" && (
          <div style={containerStyle}>
            <label style={subLabelStyle}>Cesta</label>
            <p style={{ fontSize: "12px", color: "var(--editor-text-secondary)", margin: 0 }}>
              Este elemento não possui opções de conteúdo. Use a aba "Avançado" para ocultá-lo.
            </p>
          </div>
        )}

        {el.type === "store-product-card" && (
          <div style={containerStyle}>
            <label style={subLabelStyle}>Card do Produto</label>
            <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", margin: "0 0 12px" }}>
              Escolha o que aparece em cada card de produto da vitrine.
            </p>
            <Toggle
              label="Badge de Desconto (%)"
              checked={s.data.showDiscountBadge !== false}
              onChange={(v) => updateSectionData(s.id, "showDiscountBadge", v)}
            />
            <Toggle
              label="Tag do Produto"
              checked={s.data.showTag !== false}
              onChange={(v) => updateSectionData(s.id, "showTag", v)}
            />
            <Toggle
              label="Marca"
              checked={s.data.showBrand === true}
              onChange={(v) => updateSectionData(s.id, "showBrand", v)}
            />
            <Toggle
              label="Preço Antigo Riscado"
              checked={s.data.showOldPrice !== false}
              onChange={(v) => updateSectionData(s.id, "showOldPrice", v)}
            />
          </div>
        )}

        {el.type === "store-cep-check" && (
          <div style={containerStyle}>
            <label style={subLabelStyle}>Verificar CEP</label>
            <p style={{ fontSize: "12px", color: "var(--editor-text-secondary)", margin: 0 }}>
              Este elemento não possui opções de conteúdo. Use a aba "Avançado" para ocultá-lo. As faixas de CEP atendidas são configuradas em Configurações da Loja &rarr; Área de Entrega. No site publicado, ele só aparece para visitantes que ainda não estão logados.
            </p>
          </div>
        )}

        {el.type === "text" && (
          <div style={containerStyle}>
            <label style={subLabelStyle}>Texto do {el.label}</label>
            {el.key === "description" || el.key === "subtitle" ? (
              <textarea
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  fontSize: "13px",
                  border: "1px solid var(--editor-border)",
                  borderRadius: "5px",
                  outline: "none",
                  background: "var(--editor-bg-secondary)",
                  color: "var(--editor-text-main)",
                  minHeight: "140px",
                  resize: "vertical",
                }}
                value={s.data[el.key] || ""}
                onChange={(e) =>
                  updateSectionData(s.id, el.key, e.target.value)
                }
                placeholder="Digite o conteúdo aqui..."
              />
            ) : (
              <input
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  fontSize: "13px",
                  border: "1px solid var(--editor-border)",
                  borderRadius: "5px",
                  outline: "none",
                  background: "var(--editor-bg-secondary)",
                  color: "var(--editor-text-main)",
                }}
                value={s.data[el.key] || ""}
                onChange={(e) =>
                  updateSectionData(s.id, el.key, e.target.value)
                }
                placeholder="Digite o título aqui..."
              />
            )}
          </div>
        )}

        {el.type === "button" && (() => {
          const linkKey = el.key === "ctaText" ? "ctaLink"
            : el.key === "cta2Text" ? "cta2Link"
            : el.key === "navBtn1Text" ? "navBtn1Link"
            : el.key === "navBtn2Text" ? "navBtn2Link"
            : "ctaLink";
          const variantKey = el.key === "navBtn1Text" ? "navBtn1Variant"
            : el.key === "navBtn2Text" ? "navBtn2Variant"
            : null;
          const inputStyle = { width: "100%", padding: "10px 12px", fontSize: "13px", border: "1px solid var(--editor-border)", borderRadius: "5px", outline: "none", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)" };
          const fieldLabel = { display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" };
          return (
            <div style={containerStyle}>
              <label style={subLabelStyle}>Configuração do Botão</label>
              <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                <div>
                  <label style={fieldLabel}>Texto Exibido</label>
                  <input style={inputStyle} value={s.data[el.key] || ""} onChange={(e) => updateSectionData(s.id, el.key, e.target.value)} />
                </div>
                <div>
                  <label style={fieldLabel}>Ação ao clicar</label>
                  {(() => {
                    const typeKey = linkKey + "Type";
                    const currentType = s.data[typeKey] || (s.data[linkKey]?.startsWith('#') ? 'anchor' : 'url');
                    const followKey = linkKey + "Follow";
                    const isFollow = s.data[followKey] !== false;
                    const targetKey = linkKey + "Target";
                    const isBlank = s.data[targetKey] === '_blank';
                    const popupIdKey = linkKey + "PopupId";
                    const selectedPopupId = s.data[popupIdKey] || "";
                    const popups = allTemplates.filter(t => t.type === 'popup');

                    return (
                      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        <select
                          style={inputStyle}
                          value={currentType}
                          onChange={(e) => {
                            const newType = e.target.value;
                            updateSectionData(s.id, typeKey, newType);
                            if (newType === 'anchor' && !s.data[linkKey]?.startsWith('#')) {
                              const currentLink = s.data[linkKey] && s.data[linkKey] !== 'javascript:void(0)' ? s.data[linkKey] : '';
                              updateSectionData(s.id, linkKey, '#' + currentLink.replace('#', ''));
                            } else if (newType === 'url') {
                              const currentLink = s.data[linkKey] && s.data[linkKey] !== 'javascript:void(0)' ? s.data[linkKey] : '';
                              updateSectionData(s.id, linkKey, currentLink.startsWith('#') ? currentLink.replace('#', '') : currentLink);
                            } else if (newType === 'popup' || newType === 'none' || newType === 'legal') {
                              updateSectionData(s.id, linkKey, 'javascript:void(0)');
                            } else if (newType === 'page') {
                              updateSectionData(s.id, linkKey, '');
                            }
                          }}
                        >
                          <option value="url">Link Externo</option>
                          <option value="page">Ir para Página</option>
                          <option value="anchor">Ir para Seção (#seção)</option>
                          <option value="popup">Abrir Popup</option>
                          <option value="legal">Documentos Legais</option>
                          <option value="none">Sem Link</option>
                        </select>

                        {currentType === 'legal' && (
                          <div style={{ marginTop: "4px" }}>
                            <label style={fieldLabel}>Documento</label>
                            <LegalDocSelector
                              style={inputStyle}
                              value={s.data[linkKey + 'LegalDoc']}
                              onChange={(v) => updateSectionData(s.id, linkKey + 'LegalDoc', v)}
                            />
                          </div>
                        )}

                        {currentType === 'url' && (
                          <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "4px" }}>
                            <div>
                              <label style={fieldLabel}>URL do Link</label>
                              <input
                                style={inputStyle}
                                value={s.data[linkKey] && s.data[linkKey] !== 'javascript:void(0)' ? s.data[linkKey] : ""}
                                onChange={(e) => updateSectionData(s.id, linkKey, e.target.value)}
                                placeholder="Ex: https://google.com"
                              />
                            </div>
                            
                            {/* Toggle Seguir Links */}
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "4px", padding: "8px 0" }}>
                              <div>
                                <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--editor-text-main)" }}>Seguir Links</span>
                                <span style={{ display: "block", fontSize: "10px", color: isFollow ? "#10b981" : "#64748b", marginTop: "2px" }}>
                                  {isFollow ? "follow — Google segue os links" : "nofollow — Google não segue os links"}
                                </span>
                              </div>
                              <button
                                onClick={() => updateSectionData(s.id, followKey, !isFollow)}
                                style={{
                                  width: "36px",
                                  height: "20px",
                                  borderRadius: "5px",
                                  background: isFollow ? "#10b981" : "var(--editor-bg-primary)",
                                  position: "relative",
                                  cursor: "pointer",
                                  border: "1px solid var(--editor-border)",
                                  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                                  padding: 0,
                                  outline: "none",
                                }}
                              >
                                <div
                                  style={{
                                    width: "14px",
                                    height: "14px",
                                    background: "white",
                                    borderRadius: "50%",
                                    position: "absolute",
                                    top: "2px",
                                    left: isFollow ? "18px" : "2px",
                                    transition: "left 0.2s ease",
                                    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                                  }}
                                />
                              </button>
                            </div>

                            {/* Toggle Abrir em Outra Página */}
                            <Toggle
                              label="Abrir em outra página"
                              checked={isBlank}
                              onChange={(v) => updateSectionData(s.id, targetKey, v ? '_blank' : '_self')}
                            />
                          </div>
                        )}

                        {currentType === 'page' && (
                          <div style={{ marginTop: "4px" }}>
                            <label style={fieldLabel}>Página de Destino</label>
                            {projectPages.filter(p => p.id !== pageId).length === 0 ? (
                              <div style={{ fontSize: "11px", color: "var(--editor-text-secondary)", padding: "10px", background: "var(--editor-bg-primary)", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                                Nenhuma outra página encontrada neste projeto.
                              </div>
                            ) : (
                              <select
                                style={inputStyle}
                                value={s.data[linkKey] || ""}
                                onChange={(e) => updateSectionData(s.id, linkKey, e.target.value)}
                              >
                                <option value="">— Selecione uma página —</option>
                                {projectPages
                                  .filter(p => p.id !== pageId)
                                  .map(p => (
                                    <option key={p.id} value={`/${p.slug}.html`}>
                                      {p.title || p.slug}
                                    </option>
                                  ))}
                              </select>
                            )}
                          </div>
                        )}

                        {currentType === 'anchor' && (
                          <div style={{ marginTop: "4px" }}>
                            <label style={fieldLabel}>Seção de Destino</label>
                            <input
                              style={inputStyle}
                              value={s.data[linkKey] || ""}
                              onChange={(e) => {
                                let val = e.target.value;
                                if (val && !val.startsWith('#')) val = '#' + val;
                                updateSectionData(s.id, linkKey, val);
                              }}
                              placeholder="Ex: #contato"
                            />
                          </div>
                        )}

                        {currentType === 'popup' && (
                          <div style={{ marginTop: "4px" }}>
                            <label style={fieldLabel}>Selecionar Popup</label>
                            {popups.length === 0 ? (
                              <div style={{ fontSize: "11px", color: "var(--editor-text-secondary)", padding: "10px", background: "var(--editor-bg-primary)", borderRadius: "5px", border: "1px solid var(--editor-border)", marginTop: "4px" }}>
                                Nenhum popup encontrado. Vá em Modelos Padrão {" > "} Popups para criar.
                              </div>
                            ) : (
                              <select
                                style={inputStyle}
                                value={selectedPopupId}
                                onChange={(e) => {
                                  updateSectionData(s.id, popupIdKey, e.target.value);
                                  updateSectionData(s.id, linkKey, 'javascript:void(0)');
                                }}
                              >
                                <option value="">-- Selecione o Popup --</option>
                                {popups.map(p => (
                                  <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                              </select>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
                {variantKey && (
                  <div>
                    <label style={fieldLabel}>Estilo Visual</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      {["solid", "outline"].map((v) => (
                        <button key={v} onClick={() => updateSectionData(s.id, variantKey, v)}
                          style={{ flex: 1, padding: "8px", fontSize: "12px", fontWeight: "700", borderRadius: "5px", border: "1px solid var(--editor-border)", cursor: "pointer", background: (s.data[variantKey] || "solid") === v ? "var(--primary-color)" : "var(--editor-bg-secondary)", color: (s.data[variantKey] || "solid") === v ? "#fff" : "var(--editor-text-secondary)" }}
                        >
                          {v === "solid" ? "Sólido" : "Contorno"}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {el.type === "list" && s.type === "blog" && el.key === "posts" && (
          <>
            <div style={containerStyle}>
              <label style={subLabelStyle}>Quantidade de Colunas</label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "6px" }}>
                {[1, 2, 3, 4].map((col) => (
                  <button key={col} onClick={() => updateSectionData(s.id, "columns", col)}
                    style={{ padding: "8px 4px", fontSize: "11px", borderRadius: "5px", border: "1px solid var(--editor-border)", fontWeight: "700", background: (s.data.columns || 3) === col ? "var(--primary-color)" : "var(--editor-bg-primary)", color: (s.data.columns || 3) === col ? "white" : "#64748b", cursor: "pointer" }}
                  >{col}</button>
                ))}
              </div>
            </div>
            <div style={containerStyle}>
              <label style={subLabelStyle}>Quantidade de Artigos</label>
              <input type="number" min="1" max="20"
                value={s.data.count || 3}
                onChange={(e) => updateSectionData(s.id, "count", parseInt(e.target.value) || 3)}
                style={{ width: "100%", padding: "10px 12px", fontSize: "13px", border: "1px solid var(--editor-border)", borderRadius: "5px", outline: "none", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)" }}
              />
            </div>
            <div style={containerStyle}>
              <Toggle
                label="Exibir Texto Curto"
                checked={s.data.showExcerpt !== false}
                onChange={(v) => updateSectionData(s.id, "showExcerpt", v)}
              />
              {s.data.showExcerpt !== false && (
                <div style={{ marginTop: "12px" }}>
                  <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>Máximo de Caracteres</label>
                  <input type="number" min="50" max="500"
                    value={s.data.excerptLength || 120}
                    onChange={(e) => updateSectionData(s.id, "excerptLength", parseInt(e.target.value) || 120)}
                    style={{ width: "100%", padding: "10px 12px", fontSize: "13px", border: "1px solid var(--editor-border)", borderRadius: "5px", outline: "none", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)" }}
                  />
                </div>
              )}
            </div>
            <div style={containerStyle}>
              <Toggle
                label="Exibir Categoria"
                checked={s.data.showCategory !== false}
                onChange={(v) => updateSectionData(s.id, "showCategory", v)}
              />
            </div>
            <div style={containerStyle}>
              <label style={subLabelStyle}>Texto do Botão "Leia Mais"</label>
              <input
                style={{ width: "100%", padding: "10px 12px", fontSize: "13px", border: "1px solid var(--editor-border)", borderRadius: "5px", outline: "none", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)" }}
                value={s.data.readMoreText || "Leia Mais"}
                onChange={(e) => updateSectionData(s.id, "readMoreText", e.target.value)}
                placeholder="Leia Mais"
              />
            </div>
          </>
        )}

        {el.type === "list" && !(s.type === "blog" && el.key === "posts") && (
          <div style={containerStyle}>
            {s.type === "bancos" ? (
              <div
                style={{
                  padding: "16px",
                  background: "var(--editor-bg-deep)",
                  borderRadius: "5px",
                  border: "1px solid var(--editor-border)",
                  textAlign: "center",
                  fontSize: "13px",
                  color: "var(--editor-text-secondary)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Info size={24} color="var(--primary-color)" />
                <span>
                  Os bancos exibidos nesta seção são geridos no módulo "Intermediário de Crédito" e os seus logotipos são carregados automaticamente.
                </span>
              </div>
            ) : editingCard ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    borderBottom: "1px solid var(--editor-border)",
                    paddingBottom: "12px",
                  }}
                >
                  <button
                    onClick={() => setEditingCard(null)}
                    style={{
                      background: "var(--editor-bg-primary)",
                      border: "1px solid var(--editor-border)",
                      borderRadius: "5px",
                      padding: "6px",
                      color: "var(--editor-text-secondary)",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      fontSize: "11px",
                      fontWeight: "700",
                    }}
                  >
                    <ArrowLeft size={14} /> VOLTAR
                  </button>
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: "700",
                      color: "var(--editor-text-main)",
                    }}
                  >
                    Item {editingCard.index + 1}
                  </span>
                </div>

                {s.type !== "faq" && s.type !== "divided_services" && s.type !== "services" && s.type !== "testimonials" && s.type !== "gallery" && s.type !== "bancos" && s.type !== "carrocel_imagens" && (
                  <div
                    style={{
                      display: "flex",
                      background: "var(--editor-bg-secondary)",
                      borderRadius: "5px",
                      padding: "4px",
                      marginBottom: "8px",
                    }}
                  >
                    <button
                      onClick={() => setCardEditTab("content")}
                      style={{
                        flex: 1,
                        padding: "8px",
                        fontSize: "11px",
                        fontWeight: "700",
                        borderRadius: "5px",
                        border: "none",
                        background:
                          cardEditTab === "content"
                            ? "var(--primary-color)"
                            : "transparent",
                        color: cardEditTab === "content" ? "white" : "#64748b",
                        cursor: "pointer",
                      }}
                    >
                      CONTEÚDO
                    </button>
                    <button
                      onClick={() => setCardEditTab("style")}
                      style={{
                        flex: 1,
                        padding: "8px",
                        fontSize: "11px",
                        fontWeight: "700",
                        borderRadius: "5px",
                        border: "none",
                        background:
                          cardEditTab === "style"
                            ? "var(--primary-color)"
                            : "transparent",
                        color: cardEditTab === "style" ? "white" : "#64748b",
                        cursor: "pointer",
                      }}
                    >
                      ESTILO
                    </button>
                  </div>
                )}

                {(cardEditTab === "content" ||
                  s.type === "faq" ||
                  s.type === "services" ||
                  s.type === "divided_services") && (
                  <>
                    {editingCard.mediaType === "image" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        {(s.type === "gallery" || s.type === "bancos" || s.type === "carrocel_imagens") && (
                          <div>
                            <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>
                              Nome do Item
                            </label>
                            <input
                              style={{ width: "100%", padding: "10px 12px", fontSize: "13px", border: "1px solid var(--editor-border)", borderRadius: "5px", outline: "none", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)", boxSizing: "border-box" }}
                              value={editingCard.name || ""}
                              placeholder={`Foto ${editingCard.index + 1}`}
                              onChange={(e) => {
                                updateCard(s.id, editingCard.index, "name", e.target.value, "images");
                                setEditingCard((prev) => ({ ...prev, name: e.target.value }));
                              }}
                            />
                          </div>
                        )}
                        <div>
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            color: "var(--editor-text-secondary)",
                            marginBottom: "8px",
                          }}
                        >
                          Imagem do Item
                        </label>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "10px",
                          }}
                        >
                          { (editingCard.imageUrl || editingCard.url) && (
                            <div style={{ position: "relative", width: "100%" }}>
                              <img
                                src={normalizeImageUrl(editingCard.imageUrl || editingCard.url)}
                                alt=""
                                style={{
                                  width: "100%",
                                  height: "100px",
                                  objectFit: "cover",
                                  borderRadius: "5px",
                                  border: "1px solid var(--editor-border)",
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const dataKey = editingCard.key || "cards";
                                  const field = (s.type === "gallery" || s.type === "bancos" || s.type === "carrocel_imagens") ? "url" : "imageUrl";
                                  updateCard(
                                    s.id,
                                    editingCard.index,
                                    field,
                                    "",
                                    dataKey,
                                  );
                                  setEditingCard((prev) => ({
                                    ...prev,
                                    [field]: "",
                                  }));
                                }}
                                style={{
                                  position: "absolute",
                                  top: "8px",
                                  right: "8px",
                                  background: "#ef4444",
                                  color: "white",
                                  border: "none",
                                  borderRadius: "50%",
                                  width: "28px",
                                  height: "28px",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  cursor: "pointer",
                                  boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
                                  transition: "background 0.2s, transform 0.1s",
                                  zIndex: 10,
                                }}
                                title="Remover imagem"
                                onMouseEnter={(e) => e.currentTarget.style.background = "#dc2626"}
                                onMouseLeave={(e) => e.currentTarget.style.background = "#ef4444"}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                          <button
                            onClick={() =>
                              openMediaPicker((url) => {
                                const dataKey = editingCard.key || "cards";
                                const field = (s.type === "gallery" || s.type === "bancos" || s.type === "carrocel_imagens") ? "url" : "imageUrl";
                                updateCard(
                                  s.id,
                                  editingCard.index,
                                  field,
                                  url,
                                  dataKey,
                                );
                                setEditingCard((prev) => ({
                                  ...prev,
                                  [field]: url,
                                }));
                                setShowMediaPicker(false);
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "10px",
                              background: "var(--primary-color)",
                              color: "white",
                              border: "none",
                              borderRadius: "5px",
                              cursor: "pointer",
                              fontSize: "12px",
                              fontWeight: "700",
                            }}
                          >
                            { (editingCard.imageUrl || editingCard.url)
                              ? "Alterar Imagem"
                              : "Escolher Imagem"}
                          </button>
                          {(s.type === "gallery" || s.type === "bancos" || s.type === "carrocel_imagens") && (
                            <button
                              onClick={() => {
                                removeGalleryImage(s.id, editingCard.index);
                                setEditingCard(null);
                              }}
                              style={{
                                width: "100%",
                                padding: "10px",
                                background: "transparent",
                                color: "#ef4444",
                                border: "1px solid #ef444433",
                                borderRadius: "5px",
                                cursor: "pointer",
                                fontSize: "12px",
                                fontWeight: "700",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "6px",
                              }}
                            >
                              <Trash2 size={14} /> Excluir Imagem
                            </button>
                          )}
                          {s.type === "services" && (
                            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "4px" }}>
                              <div>
                                <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>
                                  Altura da Imagem
                                </label>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                  <input
                                    type="range"
                                    min="10"
                                    max="500"
                                    step="10"
                                    value={parseInt(editingCard.imageHeight) || 200}
                                    onChange={(e) => {
                                      const val = e.target.value + "px";
                                      const dataKey = editingCard.key || "cards";
                                      updateCard(s.id, editingCard.index, "imageHeight", val, dataKey);
                                      setEditingCard((prev) => ({ ...prev, imageHeight: val }));
                                    }}
                                    style={{ flex: 1 }}
                                  />
                                  <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--editor-text-main)", minWidth: "40px", textAlign: "right" }}>
                                    {parseInt(editingCard.imageHeight) || 200}px
                                  </span>
                                </div>
                              </div>
                              <div>
                                <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>
                                  Ajuste da Imagem
                                </label>
                                <select
                                  style={{ width: "100%", padding: "10px 12px", fontSize: "13px", border: "1px solid var(--editor-border)", borderRadius: "5px", outline: "none", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)" }}
                                  value={editingCard.imageObjectFit || "cover"}
                                  onChange={(e) => {
                                    const dataKey = editingCard.key || "cards";
                                    updateCard(s.id, editingCard.index, "imageObjectFit", e.target.value, dataKey);
                                    setEditingCard((prev) => ({ ...prev, imageObjectFit: e.target.value }));
                                  }}
                                >
                                  <option value="cover">Cobrir (recorta para preencher)</option>
                                  <option value="contain">Conter (exibe a imagem inteira)</option>
                                  <option value="fill">Esticar (distorce para preencher)</option>
                                </select>
                              </div>
                              <SpacingInput
                                label="Espaçamento Interno (Imagem)"
                                value={editingCard.imagePadding || "0px 0px 0px 0px"}
                                onChange={(v) => {
                                  const dataKey = editingCard.key || "cards";
                                  updateCard(s.id, editingCard.index, "imagePadding", v, dataKey);
                                  setEditingCard((prev) => ({ ...prev, imagePadding: v }));
                                }}
                              />
                            </div>
                          )}
                        </div>
                        </div>
                      </div>
                    )}

                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "11px",
                          color: "var(--editor-text-secondary)",
                          marginBottom: "6px",
                        }}
                      >
                        {s.type === "faq" ? "Pergunta" : s.type === "testimonials" ? "Nome do Cliente" : s.type === "gallery" ? "" : (s.type === "top_bar" || s.type === "header") ? "Texto do Item" : "Título do Item"}
                      </label>
                      {s.type !== "gallery" && (
                        <input
                          style={{
                            width: "100%",
                            padding: "10px 12px",
                            fontSize: "13px",
                            border: "1px solid var(--editor-border)",
                            borderRadius: "5px",
                            outline: "none",
                            background: "var(--editor-bg-secondary)",
                            color: "var(--editor-text-main)",
                          }}
                          value={s.type === "top_bar" ? (editingCard.text || "") : (editingCard.name || editingCard.title || editingCard.question || "")}
                          onChange={(e) => {
                            const dataKey = editingCard.key || "cards";
                            const field = s.type === "top_bar" ? "text" : s.type === "testimonials" ? "name" : "title";
                            updateCard(
                              s.id,
                              editingCard.index,
                              field,
                              e.target.value,
                              dataKey,
                            );
                            setEditingCard((prev) => ({
                              ...prev,
                              [field]: e.target.value,
                            }));
                          }}
                          placeholder={
                            s.type === "faq"
                              ? "Digite a pergunta..."
                              : s.type === "testimonials"
                              ? "Digite o nome..."
                              : s.type === "top_bar"
                              ? "Ex: (000) 000 000 000"
                              : s.type === "header"
                              ? "Ex: Sem necessidade de designer"
                              : "Digite o título..."
                          }
                        />
                      )}
                    </div>

                    {s.type === "testimonials" && (
                      <div>
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            color: "var(--editor-text-secondary)",
                            marginBottom: "6px",
                          }}
                        >
                          Cargo / Empresa
                        </label>
                        <input
                          style={{
                            width: "100%",
                            padding: "10px 12px",
                            fontSize: "13px",
                            border: "1px solid var(--editor-border)",
                            borderRadius: "5px",
                            outline: "none",
                            background: "var(--editor-bg-secondary)",
                            color: "var(--editor-text-main)",
                          }}
                          value={editingCard.role || editingCard.company || ""}
                          onChange={(e) => {
                            const dataKey = editingCard.key || "cards";
                            updateCard(
                              s.id,
                              editingCard.index,
                              "role",
                              e.target.value,
                              dataKey,
                            );
                            setEditingCard((prev) => ({
                              ...prev,
                              role: e.target.value,
                            }));
                          }}
                          placeholder="Ex: CEO, Diretor..."
                        />
                      </div>
                    )}

                    {s.type !== "top_bar" && s.type !== "gallery" && s.type !== "bancos" && s.type !== "carrocel_imagens" && s.type !== "header" && (
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "11px",
                          color: "var(--editor-text-secondary)",
                          marginBottom: "6px",
                        }}
                      >
                        {s.type === "faq" ? "Resposta" : s.type === "testimonials" ? "Testemunho" : "Descrição do Item"}
                      </label>
                      <textarea
                        style={{
                          width: "100%",
                          padding: "10px 12px",
                          fontSize: "13px",
                          border: "1px solid var(--editor-border)",
                          borderRadius: "5px",
                          outline: "none",
                          background: "var(--editor-bg-secondary)",
                          color: "var(--editor-text-main)",
                          minHeight: "80px",
                          resize: "vertical",
                        }}
                        value={
                          editingCard.quote || editingCard.description || editingCard.answer || ""
                        }
                        onChange={(e) => {
                          const dataKey = editingCard.key || "cards";
                          const field = s.type === "testimonials" ? "quote" : "description";
                          updateCard(
                            s.id,
                            editingCard.index,
                            field,
                            e.target.value,
                            dataKey,
                          );
                          setEditingCard((prev) => ({
                            ...prev,
                            [field]: e.target.value,
                          }));
                        }}
                        placeholder={
                          s.type === "faq"
                            ? "Digite a resposta..."
                            : s.type === "testimonials"
                            ? "Digite o testemunho..."
                            : "Digite a descrição..."
                        }
                      />
                    </div>
                    )}

                    {s.type === "services" && (
                      <div
                        style={{
                          borderTop: "1px solid var(--editor-border)",
                          paddingTop: "16px",
                          marginTop: "4px",
                        }}
                      >
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            color: "var(--editor-text-secondary)",
                            marginBottom: "12px",
                            fontWeight: "700",
                          }}
                        >
                          Configuração do Botão
                        </label>
                        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                          <input
                            placeholder="Texto do Botão (deixe vazio para ocultar)"
                            style={{
                              width: "100%",
                              padding: "10px 12px",
                              fontSize: "13px",
                              border: "1px solid var(--editor-border)",
                              borderRadius: "5px",
                              outline: "none",
                              background: "var(--editor-bg-secondary)",
                              color: "var(--editor-text-main)",
                            }}
                            value={editingCard.buttonText || ""}
                            onChange={(e) => {
                              const dataKey = editingCard.key || "cards";
                              updateCard(s.id, editingCard.index, "buttonText", e.target.value, dataKey);
                              setEditingCard((prev) => ({ ...prev, buttonText: e.target.value }));
                            }}
                          />
                          {(() => {
                            const cardBtnType = editingCard.buttonLinkType || (editingCard.buttonLink?.startsWith('#') ? 'anchor' : 'url');
                            const popups = allTemplates.filter(t => t.type === 'popup');
                            const fldStyle = {
                              width: "100%",
                              padding: "10px 12px",
                              fontSize: "13px",
                              border: "1px solid var(--editor-border)",
                              borderRadius: "5px",
                              outline: "none",
                              background: "var(--editor-bg-secondary)",
                              color: "var(--editor-text-main)",
                            };
                            const fldLabel = { display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" };
                            return (
                              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                <div>
                                  <label style={fldLabel}>Ação ao clicar</label>
                                  <select
                                    style={fldStyle}
                                    value={cardBtnType}
                                    onChange={(e) => {
                                      const newType = e.target.value;
                                      const dataKey = editingCard.key || "cards";
                                      updateCard(s.id, editingCard.index, "buttonLinkType", newType, dataKey);
                                      setEditingCard((prev) => ({ ...prev, buttonLinkType: newType }));
                                      if (newType === 'anchor' && !editingCard.buttonLink?.startsWith('#')) {
                                        const curr = editingCard.buttonLink && editingCard.buttonLink !== 'javascript:void(0)' ? editingCard.buttonLink : '';
                                        const newLink = '#' + curr.replace('#', '');
                                        updateCard(s.id, editingCard.index, "buttonLink", newLink, dataKey);
                                        setEditingCard((prev) => ({ ...prev, buttonLink: newLink }));
                                      } else if (newType === 'url') {
                                        const curr = editingCard.buttonLink && editingCard.buttonLink !== 'javascript:void(0)' ? editingCard.buttonLink : '';
                                        const newLink = curr.startsWith('#') ? curr.replace('#', '') : curr;
                                        updateCard(s.id, editingCard.index, "buttonLink", newLink, dataKey);
                                        setEditingCard((prev) => ({ ...prev, buttonLink: newLink }));
                                      } else if (newType === 'popup' || newType === 'none' || newType === 'legal') {
                                        updateCard(s.id, editingCard.index, "buttonLink", 'javascript:void(0)', dataKey);
                                        setEditingCard((prev) => ({ ...prev, buttonLink: 'javascript:void(0)' }));
                                      } else if (newType === 'page') {
                                        updateCard(s.id, editingCard.index, "buttonLink", '', dataKey);
                                        setEditingCard((prev) => ({ ...prev, buttonLink: '' }));
                                      }
                                    }}
                                  >
                                    <option value="url">Link Externo</option>
                                    <option value="page">Ir para Página</option>
                                    <option value="anchor">Ir para Seção (#seção)</option>
                                    <option value="popup">Abrir Popup</option>
                                    <option value="legal">Documentos Legais</option>
                                    <option value="none">Sem Link</option>
                                  </select>
                                </div>
                                {cardBtnType === 'legal' && (
                                  <div>
                                    <label style={fldLabel}>Documento</label>
                                    <LegalDocSelector
                                      style={fldStyle}
                                      value={editingCard.buttonLegalDoc}
                                      onChange={(v) => {
                                        const dataKey = editingCard.key || "cards";
                                        updateCard(s.id, editingCard.index, "buttonLegalDoc", v, dataKey);
                                        setEditingCard((prev) => ({ ...prev, buttonLegalDoc: v }));
                                      }}
                                    />
                                  </div>
                                )}
                                {cardBtnType === 'url' && (
                                  <div>
                                    <label style={fldLabel}>URL do Link</label>
                                    <input
                                      style={fldStyle}
                                      value={editingCard.buttonLink && editingCard.buttonLink !== 'javascript:void(0)' ? editingCard.buttonLink : ""}
                                      onChange={(e) => {
                                        const dataKey = editingCard.key || "cards";
                                        updateCard(s.id, editingCard.index, "buttonLink", e.target.value, dataKey);
                                        setEditingCard((prev) => ({ ...prev, buttonLink: e.target.value }));
                                      }}
                                      placeholder="Ex: https://google.com"
                                    />
                                  </div>
                                )}
                                {cardBtnType === 'page' && (
                                  <div>
                                    <label style={fldLabel}>Página de Destino</label>
                                    {projectPages.filter(p => p.id !== pageId).length === 0 ? (
                                      <div style={{ fontSize: "11px", color: "var(--editor-text-secondary)", padding: "10px", background: "var(--editor-bg-primary)", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                                        Nenhuma outra página encontrada neste projeto.
                                      </div>
                                    ) : (
                                      <select
                                        style={fldStyle}
                                        value={editingCard.buttonLink || ""}
                                        onChange={(e) => {
                                          const dataKey = editingCard.key || "cards";
                                          updateCard(s.id, editingCard.index, "buttonLink", e.target.value, dataKey);
                                          setEditingCard((prev) => ({ ...prev, buttonLink: e.target.value }));
                                        }}
                                      >
                                        <option value="">— Selecione uma página —</option>
                                        {projectPages.filter(p => p.id !== pageId).map(p => (
                                          <option key={p.id} value={`/${p.slug}.html`}>{p.title || p.slug}</option>
                                        ))}
                                      </select>
                                    )}
                                  </div>
                                )}
                                {cardBtnType === 'anchor' && (
                                  <div>
                                    <label style={fldLabel}>Seção de Destino</label>
                                    <input
                                      style={fldStyle}
                                      value={editingCard.buttonLink || ""}
                                      onChange={(e) => {
                                        let val = e.target.value;
                                        if (val && !val.startsWith('#')) val = '#' + val;
                                        const dataKey = editingCard.key || "cards";
                                        updateCard(s.id, editingCard.index, "buttonLink", val, dataKey);
                                        setEditingCard((prev) => ({ ...prev, buttonLink: val }));
                                      }}
                                      placeholder="Ex: #contato"
                                    />
                                  </div>
                                )}
                                {cardBtnType === 'popup' && (
                                  <div>
                                    <label style={fldLabel}>Selecionar Popup</label>
                                    {popups.length === 0 ? (
                                      <div style={{ fontSize: "11px", color: "var(--editor-text-secondary)", padding: "10px", background: "var(--editor-bg-primary)", borderRadius: "5px", border: "1px solid var(--editor-border)", marginTop: "4px" }}>
                                        Nenhum popup encontrado. Vá em Modelos Padrão {" > "} Popups para criar.
                                      </div>
                                    ) : (
                                      <select
                                        style={fldStyle}
                                        value={editingCard.buttonLinkPopupId || ""}
                                        onChange={(e) => {
                                          const dataKey = editingCard.key || "cards";
                                          updateCard(s.id, editingCard.index, "buttonLinkPopupId", e.target.value, dataKey);
                                          updateCard(s.id, editingCard.index, "buttonLink", 'javascript:void(0)', dataKey);
                                          setEditingCard((prev) => ({ ...prev, buttonLinkPopupId: e.target.value, buttonLink: 'javascript:void(0)' }));
                                        }}
                                      >
                                        <option value="">-- Selecione o Popup --</option>
                                        {popups.map(p => (
                                          <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                      </select>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    )}

                    {s.type !== "faq" && s.type !== "divided_services" && s.type !== "services" && s.type !== "testimonials" && s.type !== "gallery" && s.type !== "bancos" && s.type !== "carrocel_imagens" && s.type !== "top_bar" && s.type !== "header" && el.key !== "heroItems" && (
                      <div
                        style={{
                          borderTop: "1px solid var(--editor-border)",
                          paddingTop: "16px",
                          marginTop: "4px",
                        }}
                      >
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            color: "var(--editor-text-secondary)",
                            marginBottom: "12px",
                            fontWeight: "700",
                          }}
                        >
                          Botão de Ação
                        </label>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "10px",
                          }}
                        >
                          <input
                            placeholder="Texto do Botão"
                            style={{
                              width: "100%",
                              padding: "10px 12px",
                              fontSize: "13px",
                              border: "1px solid var(--editor-border)",
                              borderRadius: "5px",
                              outline: "none",
                              background: "var(--editor-bg-secondary)",
                              color: "var(--editor-text-main)",
                            }}
                            value={editingCard.buttonText || ""}
                            onChange={(e) => {
                              const dataKey = editingCard.key || "cards";
                              updateCard(
                                s.id,
                                editingCard.index,
                                "buttonText",
                                e.target.value,
                                dataKey,
                              );
                              setEditingCard((prev) => ({
                                ...prev,
                                buttonText: e.target.value,
                              }));
                            }}
                          />
                          <input
                            placeholder="Link (ex: #contato)"
                            style={{
                              width: "100%",
                              padding: "10px 12px",
                              fontSize: "13px",
                              border: "1px solid var(--editor-border)",
                              borderRadius: "5px",
                              outline: "none",
                              background: "var(--editor-bg-secondary)",
                              color: "var(--editor-text-main)",
                            }}
                            value={editingCard.buttonLink || ""}
                            onChange={(e) => {
                              const dataKey = editingCard.key || "cards";
                              updateCard(
                                s.id,
                                editingCard.index,
                                "buttonLink",
                                e.target.value,
                                dataKey,
                              );
                              setEditingCard((prev) => ({
                                ...prev,
                                buttonLink: e.target.value,
                              }));
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {/* "Itens" do Formulário de Contato/Header (heroItems) é uma lista simples de
                        ícone + texto — um "Botão de Ação" completo não fazia sentido aqui (ver bloco
                        acima, agora excluído para este elemento). Em vez disso, cada item pode
                        opcionalmente virar um link (o item inteiro passa a ser clicável), com o
                        mesmo seletor "Ação ao clicar" usado no botão dos cards de Serviços. */}
                    {el.key === "heroItems" && (() => {
                      const itemLinkType = editingCard.linkType || (editingCard.link?.startsWith('#') ? 'anchor' : 'url');
                      const popups = allTemplates.filter(t => t.type === 'popup');
                      const fldStyle = {
                        width: "100%",
                        padding: "10px 12px",
                        fontSize: "13px",
                        border: "1px solid var(--editor-border)",
                        borderRadius: "5px",
                        outline: "none",
                        background: "var(--editor-bg-secondary)",
                        color: "var(--editor-text-main)",
                      };
                      const fldLabel = { display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" };
                      return (
                        <div
                          style={{
                            borderTop: "1px solid var(--editor-border)",
                            paddingTop: "16px",
                            marginTop: "4px",
                          }}
                        >
                          <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "12px", fontWeight: "700" }}>
                            Link do Item
                          </label>
                          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                            <div>
                              <label style={fldLabel}>Ação ao clicar</label>
                              <select
                                style={fldStyle}
                                value={itemLinkType}
                                onChange={(e) => {
                                  const newType = e.target.value;
                                  updateCard(s.id, editingCard.index, "linkType", newType, "heroItems");
                                  setEditingCard((prev) => ({ ...prev, linkType: newType }));
                                  if (newType === 'anchor' && !editingCard.link?.startsWith('#')) {
                                    const curr = editingCard.link && editingCard.link !== 'javascript:void(0)' ? editingCard.link : '';
                                    const newLink = '#' + curr.replace('#', '');
                                    updateCard(s.id, editingCard.index, "link", newLink, "heroItems");
                                    setEditingCard((prev) => ({ ...prev, link: newLink }));
                                  } else if (newType === 'url') {
                                    const curr = editingCard.link && editingCard.link !== 'javascript:void(0)' ? editingCard.link : '';
                                    const newLink = curr.startsWith('#') ? curr.replace('#', '') : curr;
                                    updateCard(s.id, editingCard.index, "link", newLink, "heroItems");
                                    setEditingCard((prev) => ({ ...prev, link: newLink }));
                                  } else if (newType === 'popup' || newType === 'none' || newType === 'legal') {
                                    updateCard(s.id, editingCard.index, "link", 'javascript:void(0)', "heroItems");
                                    setEditingCard((prev) => ({ ...prev, link: 'javascript:void(0)' }));
                                  } else if (newType === 'page') {
                                    updateCard(s.id, editingCard.index, "link", '', "heroItems");
                                    setEditingCard((prev) => ({ ...prev, link: '' }));
                                  }
                                }}
                              >
                                <option value="url">Link Externo</option>
                                <option value="page">Ir para Página</option>
                                <option value="anchor">Ir para Seção (#seção)</option>
                                <option value="popup">Abrir Popup</option>
                                <option value="legal">Documentos Legais</option>
                                <option value="none">Sem Link</option>
                              </select>
                            </div>
                            {itemLinkType === 'legal' && (
                              <div>
                                <label style={fldLabel}>Documento</label>
                                <LegalDocSelector
                                  style={fldStyle}
                                  value={editingCard.linkLegalDoc}
                                  onChange={(v) => {
                                    updateCard(s.id, editingCard.index, "linkLegalDoc", v, "heroItems");
                                    setEditingCard((prev) => ({ ...prev, linkLegalDoc: v }));
                                  }}
                                />
                              </div>
                            )}
                            {itemLinkType === 'url' && (
                              <div>
                                <label style={fldLabel}>URL do Link</label>
                                <input
                                  style={fldStyle}
                                  value={editingCard.link && editingCard.link !== 'javascript:void(0)' ? editingCard.link : ""}
                                  onChange={(e) => {
                                    updateCard(s.id, editingCard.index, "link", e.target.value, "heroItems");
                                    setEditingCard((prev) => ({ ...prev, link: e.target.value }));
                                  }}
                                  placeholder="Ex: https://google.com"
                                />
                              </div>
                            )}
                            {itemLinkType === 'page' && (
                              <div>
                                <label style={fldLabel}>Página de Destino</label>
                                {projectPages.filter(p => p.id !== pageId).length === 0 ? (
                                  <div style={{ fontSize: "11px", color: "var(--editor-text-secondary)", padding: "10px", background: "var(--editor-bg-primary)", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                                    Nenhuma outra página encontrada neste projeto.
                                  </div>
                                ) : (
                                  <select
                                    style={fldStyle}
                                    value={editingCard.link || ""}
                                    onChange={(e) => {
                                      updateCard(s.id, editingCard.index, "link", e.target.value, "heroItems");
                                      setEditingCard((prev) => ({ ...prev, link: e.target.value }));
                                    }}
                                  >
                                    <option value="">— Selecione uma página —</option>
                                    {projectPages.filter(p => p.id !== pageId).map(p => (
                                      <option key={p.id} value={`/${p.slug}.html`}>{p.title || p.slug}</option>
                                    ))}
                                  </select>
                                )}
                              </div>
                            )}
                            {itemLinkType === 'anchor' && (
                              <div>
                                <label style={fldLabel}>Seção de Destino</label>
                                <input
                                  style={fldStyle}
                                  value={editingCard.link || ""}
                                  onChange={(e) => {
                                    let val = e.target.value;
                                    if (val && !val.startsWith('#')) val = '#' + val;
                                    updateCard(s.id, editingCard.index, "link", val, "heroItems");
                                    setEditingCard((prev) => ({ ...prev, link: val }));
                                  }}
                                  placeholder="Ex: #contato"
                                />
                              </div>
                            )}
                            {itemLinkType === 'popup' && (
                              <div>
                                <label style={fldLabel}>Selecionar Popup</label>
                                {popups.length === 0 ? (
                                  <div style={{ fontSize: "11px", color: "var(--editor-text-secondary)", padding: "10px", background: "var(--editor-bg-primary)", borderRadius: "5px", border: "1px solid var(--editor-border)", marginTop: "4px" }}>
                                    Nenhum popup encontrado. Vá em Modelos Padrão {" > "} Popups para criar.
                                  </div>
                                ) : (
                                  <select
                                    style={fldStyle}
                                    value={editingCard.linkPopupId || ""}
                                    onChange={(e) => {
                                      updateCard(s.id, editingCard.index, "linkPopupId", e.target.value, "heroItems");
                                      updateCard(s.id, editingCard.index, "link", 'javascript:void(0)', "heroItems");
                                      setEditingCard((prev) => ({ ...prev, linkPopupId: e.target.value, link: 'javascript:void(0)' }));
                                    }}
                                  >
                                    <option value="">-- Selecione o Popup --</option>
                                    {popups.map(p => (
                                      <option key={p.id} value={p.id}>{p.name}</option>
                                    ))}
                                  </select>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </>
                )}

                {(cardEditTab === "style" || s.type === "services" || s.type === "divided_services") && s.type !== "faq" && s.type !== "gallery" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    {editingCard.mediaType === "icon" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        <ColorInput
                          presets={projectColors}
                          label="Cor do Ícone"
                          value={editingCard.iconColor || "var(--primary-color)"}
                          onChange={(v) => {
                            const dataKey = editingCard.key || "cards";
                            updateCard(s.id, editingCard.index, "iconColor", v, dataKey);
                            setEditingCard((prev) => ({ ...prev, iconColor: v }));
                          }}
                        />
                        <div>
                          <label
                            style={{
                              display: "block",
                              fontSize: "11px",
                              color: "var(--editor-text-secondary)",
                              marginBottom: "4px",
                            }}
                          >
                            Ícone
                          </label>
                          <button
                            onClick={() => {
                              setIconPickingTarget({
                                sectionId: s.id,
                                cardIndex: editingCard.index,
                                dataKey: el.key,
                              });
                              setShowIconPicker(true);
                            }}
                            style={{
                              width: "100%",
                              padding: "12px",
                              background: "var(--editor-bg-deep)",
                              border: "1px solid var(--editor-border)",
                              borderRadius: "5px",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "8px",
                              boxSizing: "border-box",
                            }}
                          >
                            {LucideIcons[editingCard.icon || "Star"]
                              ? React.createElement(
                                  LucideIcons[editingCard.icon || "Star"],
                                  {
                                    size: 20,
                                    color: editingCard.iconColor || "var(--primary-color)",
                                  },
                                )
                              : React.createElement(LucideIcons.Star, { size: 20 })}
                            <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--primary-color)" }}>
                              MUDAR
                            </span>
                          </button>
                        </div>
                        {(s.type === "header" || s.type === "contact_form") && (
                          <SliderInput
                            label="Tamanho do Ícone"
                            value={editingCard.iconSize || s.style?.heroItemsIconSize || 22}
                            onChange={(v) => {
                              const dataKey = editingCard.key || "cards";
                              updateCard(s.id, editingCard.index, "iconSize", v, dataKey);
                              setEditingCard((prev) => ({ ...prev, iconSize: v }));
                            }}
                            min={12}
                            max={48}
                          />
                        )}
                      </div>
                    )}
                    {(s.type === "header" || s.type === "contact_form") && (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                          borderTop: "1px solid var(--editor-border)",
                          paddingTop: "16px",
                          marginTop: "4px",
                        }}
                      >
                        <label
                          style={{
                            display: "block",
                            fontSize: "11px",
                            color: "var(--editor-text-secondary)",
                            marginBottom: "4px",
                          }}
                        >
                          Texto do Item
                        </label>
                        <ColorInput
                          presets={projectColors}
                          label="Cor do Texto"
                          value={editingCard.titleColor || s.style?.textColor || "#333333"}
                          onChange={(v) => {
                            const dataKey = editingCard.key || "cards";
                            updateCard(s.id, editingCard.index, "titleColor", v, dataKey);
                            setEditingCard((prev) => ({ ...prev, titleColor: v }));
                          }}
                        />
                        <FontFamilyInput
                          label="Fonte"
                          value={editingCard.titleFont || ""}
                          onChange={(v) => {
                            const dataKey = editingCard.key || "cards";
                            updateCard(s.id, editingCard.index, "titleFont", v, dataKey);
                            setEditingCard((prev) => ({ ...prev, titleFont: v }));
                          }}
                        />
                        <FontWeightInput
                          label="Peso"
                          value={editingCard.titleWeight || ""}
                          onChange={(v) => {
                            const dataKey = editingCard.key || "cards";
                            updateCard(s.id, editingCard.index, "titleWeight", v, dataKey);
                            setEditingCard((prev) => ({ ...prev, titleWeight: v }));
                          }}
                        />
                        <SliderInput
                          label="Tamanho da Fonte"
                          value={parseInt(editingCard.titleSize) || 16}
                          onChange={(v) => {
                            const dataKey = editingCard.key || "cards";
                            const val = `${v}px`;
                            updateCard(s.id, editingCard.index, "titleSize", val, dataKey);
                            setEditingCard((prev) => ({ ...prev, titleSize: val }));
                          }}
                          min={12}
                          max={28}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                <label style={subLabelStyle}>
                  Gerenciar Itens
                </label>
                {s.data.mediaType !== undefined && s.type !== "faq" && s.type !== "testimonials" && (
                  <div
                    style={{
                      padding: "12px",
                      background: "var(--editor-bg-deep)",
                      borderRadius: "5px",
                      border: "1px solid var(--editor-border)",
                      marginBottom: "8px",
                    }}
                  >
                    <label
                      style={{
                        display: "block",
                        fontSize: "10px",
                        color: "var(--primary-color)",
                        fontWeight: "800",
                        marginBottom: "8px",
                        textTransform: "uppercase",
                      }}
                    >
                      Tipo de Mídia dos Itens
                    </label>
                    <div
                      style={{
                        display: "flex",
                        gap: "4px",
                        background: "var(--editor-bg-secondary)",
                        padding: "4px",
                        borderRadius: "5px",
                      }}
                    >
                      {[
                        { id: "icon", label: "Ícones" },
                        { id: "image", label: "Imagens" },
                        { id: "none", label: "Nenhum" },
                      ]
                        .filter(
                          (m) =>
                            s.type !== "divided_services" || m.id !== "image",
                        )
                        .map((m) => (
                          <button
                            key={m.id}
                            onClick={() =>
                              updateSectionData(s.id, "mediaType", m.id)
                            }
                            style={{
                              flex: 1,
                              padding: "6px 2px",
                              fontSize: "10px",
                              borderRadius: "5px",
                              border: "none",
                              background:
                                (s.data.mediaType || "icon") === m.id
                                  ? "var(--primary-color)"
                                  : "transparent",
                              color:
                                (s.data.mediaType || "icon") === m.id
                                  ? "white"
                                  : "#64748b",
                              cursor: "pointer",
                              fontWeight: "700",
                            }}
                          >
                            {m.label}
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  {(s.data[el.key] || []).map((item, idx) => (
                    <div
                      key={idx}
                      draggable
                      onDragStart={() => { dragItemRef.current = idx; }}
                      onDragEnter={() => { dragOverItemRef.current = idx; }}
                      onDragOver={(e) => e.preventDefault()}
                      onDragEnd={() => {
                        const from = dragItemRef.current;
                        const to = dragOverItemRef.current;
                        if (from === null || to === null || from === to) {
                          dragItemRef.current = null;
                          dragOverItemRef.current = null;
                          return;
                        }
                        const items = [...(s.data[el.key] || [])];
                        const [moved] = items.splice(from, 1);
                        items.splice(to, 0, moved);
                        updateSectionData(s.id, el.key, items);
                        dragItemRef.current = null;
                        dragOverItemRef.current = null;
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        background: "var(--editor-bg-deep)",
                        padding: "10px",
                        borderRadius: "5px",
                        border: "1px solid var(--editor-border)",
                        transition: "all 0.2s",
                        cursor: "grab",
                      }}
                    >
                      <div
                        style={{
                          color: "var(--editor-text-muted, #94a3b8)",
                          display: "flex",
                          alignItems: "center",
                          flexShrink: 0,
                        }}
                      >
                        <GripVertical size={16} />
                      </div>
                      <div
                        style={{
                          width: "28px",
                          height: "28px",
                          borderRadius: "5px",
                          background: "var(--editor-bg-primary)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "11px",
                          fontWeight: "800",
                          color: "var(--primary-color)",
                          border: "1px solid var(--editor-border)",
                          flexShrink: 0,
                        }}
                      >
                        {idx + 1}
                      </div>
                      <div style={{ flex: 1, overflow: "hidden" }}>
                        <div
                          style={{
                            fontSize: "12px",
                            fontWeight: "700",
                            color: "var(--editor-text-main)",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {item.name || item.title || item.question || `Item ${idx + 1}`}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          onClick={() => {
                            setEditingCard({
                              ...item,
                              sectionId: s.id,
                              index: idx,
                              key: el.key,
                              mediaType: (s.type === "gallery" || s.type === "bancos" || s.type === "carrocel_imagens") ? "image" : (s.data.mediaType || "icon"),
                            });
                            setCardEditTab("content");
                          }}
                          style={{
                            background: "var(--editor-bg-primary)",
                            border: "1px solid var(--editor-border)",
                            borderRadius: "5px",
                            padding: "6px",
                            color: "var(--primary-color)",
                            cursor: "pointer",
                          }}
                          title="Editar Item"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() =>
                            setItemToDelete({
                              sectionId: s.id,
                              index: idx,
                              key: el.key,
                            })
                          }
                          style={{
                            background: "var(--editor-bg-primary)",
                            border: "1px solid #ef444433",
                            borderRadius: "5px",
                            padding: "6px",
                            color: "#ef4444",
                            cursor: "pointer",
                          }}
                          title="Remover Item"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}

                  <button
                    onClick={() => {
                      const template = SECTION_TEMPLATES[s.type];
                      const defaultItems =
                        template?.defaultData?.[el.key] || [];
                      let newItem =
                        defaultItems.length > 0
                          ? { ...defaultItems[0] }
                          : { title: "Novo Item", description: "" };

                      if (s.type === "faq") {
                        newItem = {
                          ...newItem,
                          question: "Nova Pergunta",
                          answer: "Nova Resposta",
                        };
                      } else if (s.type === "testimonials") {
                        newItem = {
                          ...newItem,
                          name: "Novo Cliente",
                          role: "Cargo / Empresa",
                          quote: "Excelente serviço e atendimento!",
                          imageUrl: "",
                        };
                      } else if (s.type === "header") {
                        newItem = {
                          ...newItem,
                          icon: newItem.icon || "Check",
                          iconColor: newItem.iconColor || "var(--primary-color)",
                          title: "Novo Item",
                          description: "",
                        };
                      } else {
                        newItem = {
                          ...newItem,
                          title: "Novo Item",
                          description: "Descrição do item...",
                        };
                      }
                      const newItems = [...(s.data[el.key] || []), newItem];
                      updateSectionData(s.id, el.key, newItems);
                    }}
                    style={{
                      width: "100%",
                      padding: "12px",
                      background: "var(--primary-color)",
                      color: "white",
                      border: "none",
                      borderRadius: "5px",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                      marginTop: "8px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      boxShadow:
                        "0 4px 6px rgba(var(--primary-color-rgb), 0.2)",
                    }}
                  >
                    <Plus size={16} /> Adicionar Novo Item
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {el.type === "nav" && (
          <div style={containerStyle}>
            <label style={subLabelStyle}>Menu de Navegação</label>
            <select
              value={s.data.menuId || ""}
              onChange={(e) => updateSectionData(s.id, "menuId", e.target.value)}
              style={{ width: "100%", padding: "10px 12px", fontSize: "13px", border: "1px solid var(--editor-border)", borderRadius: "5px", background: "var(--editor-bg-primary)", color: "var(--editor-text-main)", outline: "none" }}
            >
              <option value="">— Nenhum menu —</option>
              {menus.map((m) => (
                <option key={m.id} value={m.id}>{m.title || m.name}</option>
              ))}
            </select>
            {s.data.menuId && !menus.find(m => String(m.id) === String(s.data.menuId)) && (
              <p style={{ fontSize: "11px", color: "#ef4444", marginTop: "6px" }}>Menu não encontrado.</p>
            )}
          </div>
        )}

        {el.type === "form" && (
          <div style={containerStyle}>
            <label style={subLabelStyle}>Formulário</label>
            <select
              value={s.data.formId || ""}
              onChange={(e) => updateSectionData(s.id, "formId", e.target.value)}
              style={{ width: "100%", padding: "10px 12px", fontSize: "13px", border: "1px solid var(--editor-border)", borderRadius: "5px", background: "var(--editor-bg-primary)", color: "var(--editor-text-main)", outline: "none" }}
            >
              <option value="">— Selecionar formulário —</option>
              {forms.map((f) => (
                <option key={f.id} value={f.id}>{f.title}{f.is_published ? "" : " (Rascunho)"}</option>
              ))}
            </select>
            {s.data.formId && !forms.find(f => String(f.id) === String(s.data.formId)) && (
              <p style={{ fontSize: "11px", color: "#ef4444", marginTop: "6px" }}>Formulário não encontrado.</p>
            )}
            {forms.length === 0 && (
              <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginTop: "6px", lineHeight: "1.5" }}>
                Você ainda não criou nenhum formulário. Vá em <strong>Formulários</strong> no painel do projeto para criar um.
              </p>
            )}
          </div>
        )}

        {el.type === "info" && (
          <div style={containerStyle}>
            <label style={subLabelStyle}>Visibilidade das Informações</label>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px", padding: "4px 0" }}>
              <Toggle
                label="Mostrar Data"
                checked={s.data.showDate !== false}
                onChange={(v) => updateSectionData(s.id, "showDate", v)}
              />
              <Toggle
                label="Mostrar Categoria"
                checked={s.data.showCategory !== false}
                onChange={(v) => updateSectionData(s.id, "showCategory", v)}
              />
            </div>
            <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginTop: "8px", lineHeight: "1.5" }}>
              A data e a categoria serão preenchidas automaticamente com os dados reais do artigo quando a página for exibida.
            </p>
          </div>
        )}

        {el.type === "richtext" && (
          <div style={containerStyle}>
            <label style={subLabelStyle}>Conteúdo do Texto</label>
            <RichTextEditor
              value={s.data.content || ""}
              onChange={(v) => updateSectionData(s.id, "content", v)}
              projectColors={projectColors}
            />
          </div>
        )}

        {/* ===== FOOTER COLUMN ELEMENT EDITORS ===== */}
        {el.type === "footer-col" && (() => {
          const col = (s.data.columns || [])[el.colIndex] || {};

          const iStyle = {
            width: "100%", padding: "10px 12px", fontSize: "13px",
            border: "1px solid var(--editor-border)", borderRadius: "5px",
            background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)",
            outline: "none", boxSizing: "border-box",
          };

          /* ---------- LOGOTIPO ---------- */
          if (el.colField === "logoUrl") return (
            <div style={containerStyle}>
              <label style={subLabelStyle}>Logotipo</label>
              {col.logoUrl && (
                <div style={{ position: "relative", marginBottom: "12px" }}>
                  <img src={col.logoUrl} alt="Logo" style={{ width: "100%", borderRadius: "5px", border: "1px solid var(--editor-border)", maxHeight: "140px", objectFit: "contain", background: "#000", padding: "8px" }} />
                  <button onClick={() => updateFooterColumn(s.id, el.colIndex, "logoUrl", "")} style={{ position: "absolute", top: "8px", right: "8px", background: "rgba(239,68,68,0.9)", color: "white", border: "none", borderRadius: "5px", width: "28px", height: "28px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Trash2 size={13} />
                  </button>
                </div>
              )}
              <button
                onClick={() => openMediaPicker((url) => { updateFooterColumn(s.id, el.colIndex, "logoUrl", url); setShowMediaPicker(false); })}
                style={{ width: "100%", padding: "12px", fontSize: "13px", background: "var(--primary-color)", color: "white", border: "none", borderRadius: "5px", cursor: "pointer", fontWeight: "700", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}
              >
                <LucideImage size={18} />
                {col.logoUrl ? "Alterar Logo" : "Escolher Logo"}
              </button>
              <div style={{ marginTop: "16px" }}>
                <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>Altura do Logo</label>
                <input type="range" min="24" max="120" step="2"
                  value={parseInt(s.style?.footerLogoHeight) || 40}
                  onChange={(e) => updateSectionStyle(s.id, "footerLogoHeight", `${e.target.value}px`)}
                  style={{ width: "100%", accentColor: "var(--primary-color)" }}
                />
                <span style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>{parseInt(s.style?.footerLogoHeight) || 40}px</span>
              </div>
            </div>
          );

          /* ---------- SOBRE (descrição) ---------- */
          if (el.colField === "description") return (
            <div style={containerStyle}>
              <label style={subLabelStyle}>Texto "Sobre"</label>
              <textarea
                value={col.description || ""}
                onChange={(e) => updateFooterColumn(s.id, el.colIndex, "description", e.target.value)}
                placeholder="Breve descrição sobre a empresa..."
                rows={5}
                style={{ ...iStyle, resize: "vertical", fontFamily: "inherit" }}
              />
            </div>
          );

          /* ---------- REDES SOCIAIS ---------- */
          if (el.colField === "socials") {
            const editingSocialIdx = (editingFooterSocial?.sectionId === s.id && editingFooterSocial?.colIndex === el.colIndex)
              ? editingFooterSocial.socialIndex : null;
            const editingSocial = editingSocialIdx !== null ? (col.socials || [])[editingSocialIdx] : null;

            return (
              <div style={containerStyle}>
                <label style={subLabelStyle}>Redes Sociais</label>

                {editingSocial !== null ? (
                  /* ---- EDITOR EXPANDIDO de uma rede social ---- */
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    <button
                      onClick={() => setEditingFooterSocial(null)}
                      style={{ display: "flex", alignItems: "center", gap: "6px", background: "none", border: "none", color: "var(--primary-color)", fontSize: "12px", fontWeight: "700", cursor: "pointer", padding: "4px 0", marginBottom: "4px" }}
                    >
                      <ArrowLeft size={15} /> Voltar para lista
                    </button>

                    {/* Ícone */}
                    <div>
                      <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "4px" }}>Ícone e Cor</label>
                      <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                        <button
                          onClick={() => { setIconPickingTarget({ sectionId: s.id, footerColIndex: el.colIndex, footerSocialIndex: editingSocialIdx }); setShowIconPicker(true); }}
                          style={{ flex: 1, padding: "12px", background: "var(--editor-bg-deep)", border: "1px solid var(--editor-border)", borderRadius: "5px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
                        >
                          {LucideIcons[editingSocial.icon]
                            ? React.createElement(LucideIcons[editingSocial.icon], { size: 20, color: editingSocial.color || "currentColor" })
                            : React.createElement(LucideIcons.Globe, { size: 20, color: "var(--editor-text-secondary)" })
                          }
                          <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--primary-color)" }}>MUDAR</span>
                        </button>
                        <ColorInput presets={projectColors} label="" value={editingSocial.color || ""} onChange={(v) => { updateFooterSocial(s.id, el.colIndex, editingSocialIdx, "color", v); setEditingFooterSocial((prev) => prev ? { ...prev, color: v } : prev); }} />
                      </div>
                    </div>

                    {/* Tamanho */}
                    <div>
                      <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>
                        Tamanho: <strong>{editingSocial.size || 20}px</strong>
                      </label>
                      <input type="range" min={12} max={48} value={editingSocial.size || 20}
                        onChange={(e) => { const v = Number(e.target.value); updateFooterSocial(s.id, el.colIndex, editingSocialIdx, "size", v); setEditingFooterSocial((prev) => prev ? { ...prev, size: v } : prev); }}
                        style={{ width: "100%" }}
                      />
                    </div>

                    {/* URL */}
                    <div>
                      <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "4px" }}>URL</label>
                      <input
                        value={editingSocial.url || ""}
                        onChange={(e) => { updateFooterSocial(s.id, el.colIndex, editingSocialIdx, "url", e.target.value); setEditingFooterSocial((prev) => prev ? { ...prev, url: e.target.value } : prev); }}
                        placeholder="https://instagram.com/..."
                        style={iStyle}
                      />
                      <div style={{ marginTop: "8px" }}>
                        <Toggle label="Abrir em nova aba" checked={editingSocial.targetBlank !== false} onChange={(v) => { updateFooterSocial(s.id, el.colIndex, editingSocialIdx, "targetBlank", v); setEditingFooterSocial((prev) => prev ? { ...prev, targetBlank: v } : prev); }} />
                      </div>
                    </div>
                  </div>
                ) : (
                  /* ---- LISTA COMPACTA ---- */
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {(col.socials || []).map((social, sIdx) => {
                      const IconComp = LucideIcons[social.icon] || LucideIcons.Globe;
                      return (
                        <div key={sIdx} style={{ background: "var(--editor-bg-secondary)", border: "1px solid var(--editor-border)", borderRadius: "5px", padding: "8px 10px", display: "flex", alignItems: "center", gap: "8px" }}>
                          <GripVertical size={14} style={{ color: "var(--editor-text-secondary)", cursor: "grab", flexShrink: 0 }} />
                          <IconComp size={16} color={social.color || "currentColor"} style={{ flexShrink: 0 }} />
                          <span style={{ flex: 1, fontSize: "12px", color: "var(--editor-text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{social.icon || "Globe"}</span>
                          <button onClick={() => setEditingFooterSocial({ sectionId: s.id, colIndex: el.colIndex, socialIndex: sIdx })} style={{ background: "var(--editor-bg-deep)", border: "1px solid var(--editor-border)", borderRadius: "5px", width: "28px", height: "28px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            <Pencil size={12} />
                          </button>
                          <button onClick={() => removeFooterSocial(s.id, el.colIndex, sIdx)} style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "none", borderRadius: "5px", width: "28px", height: "28px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            <Trash2 size={12} />
                          </button>
                        </div>
                      );
                    })}
                    <button onClick={() => addFooterSocial(s.id, el.colIndex)} style={{ padding: "10px", background: "transparent", color: "var(--primary-color)", border: "1.5px dashed var(--primary-color)", borderRadius: "5px", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}>
                      + Adicionar Rede Social
                    </button>
                  </div>
                )}
              </div>
            );
          }

          /* ---------- COLUNAS DE LINKS ---------- */
          if (el.colField === "items") {
            const editingIdx = (editingFooterItem?.sectionId === s.id && editingFooterItem?.colIndex === el.colIndex)
              ? editingFooterItem.itemIndex
              : null;
            const editingItem = editingIdx !== null ? (col.items || [])[editingIdx] : null;
            const popups = allTemplates.filter(t => t.type === 'popup');

            // Inline link editor helper (sistema CTA)
            const renderItemLink = (item, iIdx) => {
              const lt = item.linkType || "url";
              return (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)" }}>Link</label>
                  <select value={lt} onChange={(e) => updateFooterLinkItem(s.id, el.colIndex, iIdx, "linkType", e.target.value)} style={iStyle}>
                    <option value="url">Link Externo</option>
                    <option value="page">Ir para Página</option>
                    <option value="anchor">Ir para Seção (#seção)</option>
                    <option value="popup">Abrir Popup</option>
                    <option value="legal">Documentos Legais</option>
                    <option value="none">Sem Link</option>
                  </select>
                  {lt === "legal" && (
                    <LegalDocSelector
                      style={iStyle}
                      value={item.legalDoc}
                      onChange={(v) => updateFooterLinkItem(s.id, el.colIndex, iIdx, "legalDoc", v)}
                    />
                  )}
                  {lt === "url" && <>
                    <input value={item.url || ""} onChange={(e) => updateFooterLinkItem(s.id, el.colIndex, iIdx, "url", e.target.value)} placeholder="https://..." style={iStyle} />
                    <Toggle label="Abrir em nova aba" checked={!!item.targetBlank} onChange={(v) => updateFooterLinkItem(s.id, el.colIndex, iIdx, "targetBlank", v)} />
                  </>}
                  {lt === "page" && <select value={item.url || ""} onChange={(e) => updateFooterLinkItem(s.id, el.colIndex, iIdx, "url", e.target.value)} style={iStyle}>
                    <option value="">— Selecione uma página —</option>
                    {(projectPages || []).map(p => <option key={p.id} value={`/${p.slug}.html`}>{p.title || p.slug}</option>)}
                  </select>}
                  {lt === "anchor" && <input value={item.url || ""} onChange={(e) => { let v = e.target.value; if (v && !v.startsWith("#")) v = "#" + v; updateFooterLinkItem(s.id, el.colIndex, iIdx, "url", v); }} placeholder="#secao" style={iStyle} />}
                  {lt === "popup" && (
                    popups.length === 0 ? (
                      <div style={{ fontSize: "11px", color: "var(--editor-text-secondary)", padding: "10px", background: "var(--editor-bg-primary)", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                        Nenhum popup encontrado. Vá em Modelos Padrão {" > "} Popups para criar.
                      </div>
                    ) : (
                      <select value={item.popupId || ""} onChange={(e) => updateFooterLinkItem(s.id, el.colIndex, iIdx, "popupId", e.target.value)} style={iStyle}>
                        <option value="">— Selecione um popup —</option>
                        {popups.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    )
                  )}
                </div>
              );
            };

            return (
              <div style={containerStyle}>
                {/* Título da Coluna — some enquanto edita um item específico: é o título
                    da coluna inteira (ex: "Produtos"), não do item aberto (ex: "Cantoneiras"),
                    e mostrá-lo ali só confunde sobre o que está sendo editado. */}
                {editingItem === null && (
                  <>
                    <label style={subLabelStyle}>Título da Coluna</label>
                    <input
                      value={col.title || ""}
                      onChange={(e) => updateFooterColumn(s.id, el.colIndex, "title", e.target.value)}
                      placeholder={`Ex: Coluna 0${el.colIndex}`}
                      style={{ ...iStyle, marginBottom: "20px" }}
                    />
                  </>
                )}

                {/* ---- EDITOR EXPANDIDO de um item ---- */}
                {editingItem !== null ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    {/* Botão voltar */}
                    <button
                      onClick={() => setEditingFooterItem(null)}
                      style={{ display: "flex", alignItems: "center", gap: "6px", background: "none", border: "none", color: "var(--primary-color)", fontSize: "12px", fontWeight: "700", cursor: "pointer", padding: "4px 0", marginBottom: "4px" }}
                    >
                      <ArrowLeft size={15} /> Voltar para lista
                    </button>

                    {/* Texto */}
                    <div>
                      <label style={subLabelStyle}>Texto</label>
                      <input value={editingItem.label || ""} onChange={(e) => updateFooterLinkItem(s.id, el.colIndex, editingIdx, "label", e.target.value)} placeholder="Ex: Política de Privacidade" style={iStyle} />
                    </div>

                    {/* Ícone e Cor — padrão app */}
                    <div>
                      <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "4px" }}>Ícone e Cor</label>
                      <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                        <button
                          onClick={() => { setIconPickingTarget({ sectionId: s.id, footerColIndex: el.colIndex, footerItemIndex: editingIdx }); setShowIconPicker(true); }}
                          style={{ flex: 1, padding: "12px", background: "var(--editor-bg-deep)", border: "1px solid var(--editor-border)", borderRadius: "5px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
                        >
                          {LucideIcons[editingItem.icon]
                            ? React.createElement(LucideIcons[editingItem.icon], { size: 20, color: editingItem.iconColor || "var(--primary-color)" })
                            : React.createElement(LucideIcons.Smile, { size: 20, color: "var(--editor-text-secondary)" })
                          }
                          <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--primary-color)" }}>MUDAR</span>
                        </button>
                        <ColorInput presets={projectColors} label="" value={editingItem.iconColor || "var(--primary-color)"} onChange={(v) => updateFooterLinkItem(s.id, el.colIndex, editingIdx, "iconColor", v)} />
                      </div>
                      <div style={{ marginTop: "12px" }}>
                        <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>
                          Tamanho do Ícone: <strong>{editingItem.iconSize || 14}px</strong>
                        </label>
                        <input type="range" min={10} max={40} value={editingItem.iconSize || 14}
                          onChange={(e) => updateFooterLinkItem(s.id, el.colIndex, editingIdx, "iconSize", Number(e.target.value))}
                          style={{ width: "100%" }}
                        />
                      </div>
                    </div>

                    {/* Link CTA */}
                    {renderItemLink(editingItem, editingIdx)}

                    {/* Tipografia — padrão app */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                      <span style={{ fontSize: "10px", color: "var(--primary-color)", fontWeight: "800", textTransform: "uppercase" }}>TIPOGRAFIA</span>
                      <FontFamilyInput label="Fonte" value={editingItem.fontFamily || ""} onChange={(v) => updateFooterLinkItem(s.id, el.colIndex, editingIdx, "fontFamily", v)} />
                      <FontWeightInput label="Peso" value={editingItem.fontWeight || ""} onChange={(v) => updateFooterLinkItem(s.id, el.colIndex, editingIdx, "fontWeight", v)} />
                      <FontSizeInput label="Tamanho" value={editingItem.fontSize || "14px"} onChange={(v) => updateFooterLinkItem(s.id, el.colIndex, editingIdx, "fontSize", v)} min={10} max={32} />
                      <ColorInput presets={projectColors} label="Cor do Texto" value={editingItem.color || ""} onChange={(v) => updateFooterLinkItem(s.id, el.colIndex, editingIdx, "color", v)} />
                    </div>
                  </div>

                ) : (
                  /* ---- LISTA COMPACTA estilo serviços ---- */
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    <label style={subLabelStyle}>Itens</label>
                    {(col.items || []).map((item, iIdx) => (
                      <div
                        key={iIdx}
                        draggable
                        onDragStart={() => { dragItemRef.current = iIdx; }}
                        onDragEnter={() => { dragOverItemRef.current = iIdx; }}
                        onDragOver={(e) => e.preventDefault()}
                        onDragEnd={() => {
                          const from = dragItemRef.current;
                          const to = dragOverItemRef.current;
                          if (from === null || to === null || from === to) { dragItemRef.current = null; dragOverItemRef.current = null; return; }
                          const items = [...(col.items || [])];
                          const [moved] = items.splice(from, 1);
                          items.splice(to, 0, moved);
                          updateFooterColumn(s.id, el.colIndex, "items", items);
                          dragItemRef.current = null; dragOverItemRef.current = null;
                        }}
                        style={{ display: "flex", alignItems: "center", gap: "10px", background: "var(--editor-bg-deep)", padding: "10px", borderRadius: "5px", border: "1px solid var(--editor-border)", cursor: "grab" }}
                      >
                        <div style={{ color: "var(--editor-text-secondary)", display: "flex", alignItems: "center", flexShrink: 0 }}>
                          <GripVertical size={16} />
                        </div>
                        <div style={{ width: "28px", height: "28px", borderRadius: "5px", background: "var(--editor-bg-primary)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: "800", color: "var(--primary-color)", border: "1px solid var(--editor-border)", flexShrink: 0 }}>
                          {iIdx + 1}
                        </div>
                        <div style={{ flex: 1, fontSize: "12px", fontWeight: "700", color: "var(--editor-text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {item.label || `Item ${iIdx + 1}`}
                        </div>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            onClick={() => { setEditingFooterItem({ sectionId: s.id, colIndex: el.colIndex, itemIndex: iIdx }); setActiveEditTab("content"); }}
                            style={{ background: "var(--editor-bg-primary)", border: "1px solid var(--editor-border)", borderRadius: "5px", padding: "6px", color: "var(--primary-color)", cursor: "pointer" }}
                            title="Editar"
                          ><Edit2 size={14} /></button>
                          <button
                            onClick={() => removeFooterLinkItem(s.id, el.colIndex, iIdx)}
                            style={{ background: "var(--editor-bg-primary)", border: "1px solid #ef444433", borderRadius: "5px", padding: "6px", color: "#ef4444", cursor: "pointer" }}
                            title="Remover"
                          ><Trash2 size={14} /></button>
                        </div>
                      </div>
                    ))}

                    <button
                      onClick={() => addFooterLinkItem(s.id, el.colIndex)}
                      style={{ width: "100%", padding: "12px", background: "var(--primary-color)", color: "white", border: "none", borderRadius: "5px", fontSize: "12px", fontWeight: "700", cursor: "pointer", marginTop: "4px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", boxShadow: "0 4px 6px rgba(0,0,0,0.1)" }}
                    >
                      <Plus size={16} /> Adicionar Novo Item
                    </button>
                  </div>
                )}
              </div>
            );
          }

          /* ---------- BLOCO DE TEXTO ---------- */
          if (el.colField === "content") return (
            <div style={containerStyle}>
              <label style={subLabelStyle}>Título (opcional)</label>
              <input value={col.title || ""} onChange={(e) => updateFooterColumn(s.id, el.colIndex, "title", e.target.value)} placeholder="Ex: Sobre Nós" style={{ ...iStyle, marginBottom: "16px" }} />
              <label style={subLabelStyle}>Conteúdo</label>
              <textarea value={col.content || ""} onChange={(e) => updateFooterColumn(s.id, el.colIndex, "content", e.target.value)} placeholder="Texto livre..." rows={6} style={{ ...iStyle, resize: "vertical", fontFamily: "inherit" }} />
            </div>
          );

          /* ---------- MENU DINÂMICO ---------- */
          if (el.colField === "menuId") return (
            <div style={containerStyle}>
              <label style={subLabelStyle}>Título da Coluna</label>
              <input value={col.title || ""} onChange={(e) => updateFooterColumn(s.id, el.colIndex, "title", e.target.value)} placeholder="Ex: Links Rápidos" style={{ ...iStyle, marginBottom: "16px" }} />
              <label style={subLabelStyle}>Menu de Navegação</label>
              <select value={col.menuId || ""} onChange={(e) => updateFooterColumn(s.id, el.colIndex, "menuId", e.target.value)} style={iStyle}>
                <option value="">— Selecionar menu —</option>
                {menus.map((m) => <option key={m.id} value={m.id}>{m.title || m.name}</option>)}
              </select>
              {col.menuId && !menus.find(m => String(m.id) === String(col.menuId)) && (
                <p style={{ fontSize: "11px", color: "#ef4444", marginTop: "6px" }}>Menu não encontrado.</p>
              )}
            </div>
          );

          return null;
        })()}

        {el.type === "media" && (
          <div style={containerStyle}>
            <label style={subLabelStyle}>{el.key === "logoUrl" ? "Logotipo" : "Arquivo de Imagem / Mídia"}</label>
            <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>

              {/* Logo: toggle imagem/texto */}
              {el.key === "logoUrl" && (
                <div style={{ display: "flex", gap: "6px", background: "var(--editor-bg-primary)", padding: "4px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                  {["image", "text"].map((mode) => (
                    <button key={mode}
                      onClick={() => updateSectionData(s.id, "logoType", mode)}
                      style={{ flex: 1, padding: "7px", fontSize: "12px", fontWeight: "700", borderRadius: "5px", border: "none", cursor: "pointer", background: (s.data.logoType || "image") === mode ? "var(--editor-border)" : "transparent", color: (s.data.logoType || "image") === mode ? "var(--primary-color)" : "#64748b" }}
                    >
                      {mode === "image" ? "Imagem" : "Texto"}
                    </button>
                  ))}
                </div>
              )}

              {/* Imagem */}
              {(el.key !== "logoUrl" || (s.data.logoType || "image") === "image") && (
                <>
                  {s.data[el.key] && (
                    <div style={{ position: "relative" }}>
                      <img src={normalizeImageUrl(s.data[el.key])} alt="" style={{ width: "100%", borderRadius: "5px", border: "1px solid #000", maxHeight: "180px", objectFit: "contain", background: "#000" }} />
                      <button
                        onClick={() => updateSectionData(s.id, el.key, "")}
                        title="Remover imagem"
                        style={{ position: "absolute", top: "8px", right: "8px", background: "rgba(239,68,68,0.9)", color: "white", border: "none", borderRadius: "5px", width: "28px", height: "28px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)" }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                  <button
                    onClick={() => openMediaPicker((url) => { updateSectionData(s.id, el.key, url); setShowMediaPicker(false); })}
                    style={{ width: "100%", padding: "12px", fontSize: "13px", background: "var(--primary-color)", color: "white", border: "none", borderRadius: "5px", cursor: "pointer", fontWeight: "700", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}
                  >
                    <LucideImage size={18} />
                    {el.key === "logoUrl"
                      ? s.data[el.key] ? "Alterar Logo" : "Escolher Logo"
                      : s.data[el.key] ? "Alterar Imagem" : "Escolher Imagem"}
                  </button>
                  {el.key !== "logoUrl" && s.data[el.key] && (
                    <div style={{ borderTop: "1px solid var(--editor-border)", paddingTop: "15px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                        <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "0px" }}>Escala da Imagem</label>
                        <span style={{ fontSize: "12px", fontWeight: "800", color: "var(--primary-color)" }}>{Math.round((getResponsiveValue(s.style, "headerImageScale") || 1) * 100)}%</span>
                      </div>
                      <input type="range" min="0.5" max="2.0" step="0.05" value={getResponsiveValue(s.style, "headerImageScale") || 1} onChange={(e) => updateSectionStyle(s.id, "headerImageScale", parseFloat(e.target.value))} style={{ width: "100%", cursor: "pointer", accentColor: "var(--primary-color)" }} />
                    </div>
                  )}
                </>
              )}

              {/* Texto do logo */}
              {el.key === "logoUrl" && s.data.logoType === "text" && (
                <div>
                  <label style={{ display: "block", fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "6px" }}>Texto do Logotipo</label>
                  <input
                    value={s.data.logoText || ""}
                    onChange={(e) => updateSectionData(s.id, "logoText", e.target.value)}
                    placeholder="Ex: Minha Empresa"
                    style={{ width: "100%", padding: "10px 12px", fontSize: "13px", border: "1px solid var(--editor-border)", borderRadius: "5px", outline: "none", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)", boxSizing: "border-box" }}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        background: "var(--editor-bg-secondary)",
        fontFamily: "Inter, sans-serif",
        color: "var(--editor-text-main)",
      }}
    >
      {/* Top Toolbar */}
      <header
        style={{
          height: "64px",
          background: "var(--editor-bg-secondary)",
          borderBottom: "1px solid var(--editor-bg-primary)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 24px",
          zIndex: 100,
          boxShadow:
            "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <button
            onClick={() => {
              if (hasChanges) {
                setShowExitConfirm(true);
              } else {
                navigate(`/project/${projectId}`);
              }
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              color: "var(--editor-text-secondary)",
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: "500",
            }}
          >
            <ArrowLeft style={{ width: 18, height: 18 }} /> Voltar
          </button>
          <div
            style={{ height: "20px", width: "1px", background: "var(--editor-border)" }}
          />
          <div>
            <div
              style={{ fontWeight: "600", fontSize: "14px", color: "var(--editor-text-main)" }}
            >
              {templateType === "popup"
                ? (pageTitle || "Popup")
                : templateType
                  ? (pageTitle || ({ footer: "Rodapé", header: "Cabeçalho", single_post: "Modelo de Post", single_product: "Modelo de Produto" }[templateType] || "Modelo"))
                  : (pageTitle || "Section Builder")}
            </div>
            <div style={{ fontSize: "11px", color: "#64748b" }}>
              {templateType === "popup" ? "Popup Personalizado" : templateType ? "Modelo Padrão" : `/${page?.slug}.html`}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            background: "var(--editor-bg-secondary)",
            padding: "3px",
            borderRadius: "5px",
            gap: "2px",
            border: "1px solid var(--editor-border)",
          }}
        >
          <button
            onClick={() => setPreviewMode("desktop")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 12px",
              borderRadius: "5px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: "600",
              border: "none",
              background: previewMode === "desktop" ? "var(--editor-border)" : "transparent",
              color:
                previewMode === "desktop" ? "var(--primary-color)" : "#64748b",
            }}
          >
            <Monitor style={{ width: 14, height: 14 }} /> Desktop
          </button>
          <button
            onClick={() => setPreviewMode("mobile")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 12px",
              borderRadius: "5px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: "600",
              border: "none",
              background: previewMode === "mobile" ? "var(--editor-border)" : "transparent",
              color:
                previewMode === "mobile" ? "var(--primary-color)" : "#64748b",
            }}
          >
            <Smartphone style={{ width: 14, height: 14 }} /> Mobile
          </button>
          <div style={{ width: "1px", height: "20px", background: "var(--editor-border)", margin: "0 8px" }} />
          <ThemeToggle className="scale-75" />
          <LanguageSwitcher className="scale-75" />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {hasChanges && (
            <span
              style={{
                fontSize: "12px",
                color: "#fbbf24",
                background: "rgba(251, 191, 36, 0.1)",
                padding: "3px 10px",
                borderRadius: "5px",
                fontWeight: "500",
                border: "1px solid rgba(251, 191, 36, 0.2)",
              }}
            >
              Alterações não salvas
            </span>
          )}
          {page && !templateType && !hasChanges && (
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {page.seo_settings?.last_published_at ? (
                new Date(page.updated_at).getTime() > new Date(page.seo_settings.last_published_at).getTime() + 2000 ? (
                  <span style={{ fontSize: "11px", fontWeight: "700", color: "#f59e0b", background: "rgba(245, 158, 11, 0.1)", padding: "4px 8px", borderRadius: "5px", border: "1px solid rgba(245, 158, 11, 0.2)" }}>
                    Pendente
                  </span>
                ) : (
                  <span style={{ fontSize: "11px", fontWeight: "700", color: "#10b981", background: "rgba(16, 185, 129, 0.1)", padding: "4px 8px", borderRadius: "5px", border: "1px solid rgba(16, 185, 129, 0.2)" }}>
                    Publicado
                  </span>
                )
              ) : (
                <span style={{ fontSize: "11px", fontWeight: "700", color: "#64748b", background: "rgba(100, 116, 139, 0.1)", padding: "4px 8px", borderRadius: "5px", border: "1px solid rgba(100, 116, 139, 0.2)" }}>
                  Não publicado
                </span>
              )}
            </div>
          )}

          {!templateType && (() => {
            const canView = !!publishedDomain && !!page?.seo_settings?.last_published_at;
            return (
              <button
                onClick={() => {
                  const hasIndexPage = (projectPages || []).some((p) => p.slug === "index");
                  const fileName =
                    !page?.slug || page.slug === "index" || (!hasIndexPage && page.slug === "home")
                      ? "index.html"
                      : `${page.slug}.html`;
                  window.open(`http://${publishedDomain}/${fileName}`, "_blank");
                }}
                disabled={!canView}
                title={canView ? "Ver página publicada" : "Publique a página para poder visualizá-la"}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 20px",
                  background: isDark ? "rgba(30, 41, 59, 0.5)" : "#fff",
                  color: "var(--editor-text-secondary)",
                  border: "1px solid var(--editor-border)",
                  borderRadius: "5px",
                  cursor: canView ? "pointer" : "not-allowed",
                  fontSize: "13px",
                  fontWeight: "700",
                  opacity: canView ? 1 : 0.5,
                  transition: "all 0.2s",
                }}
              >
                <Eye style={{ width: 14, height: 14 }} />
                Ver
              </button>
            );
          })()}

          <button
            onClick={handleSave}
            disabled={saving || !hasChanges}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 20px",
              background: isDark ? "rgba(30, 41, 59, 0.5)" : "#fff",
              color: "var(--primary-color)",
              border: "1px solid var(--primary-color)",
              borderRadius: "5px",
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: "700",
              opacity: saving || !hasChanges ? 0.5 : 1,
              transition: "all 0.2s",
            }}
          >
            {saving ? (
              <Loader
                style={{
                  width: 14,
                  height: 14,
                  animation: "spin 1s linear infinite",
                }}
              />
            ) : (
              <Save style={{ width: 14, height: 14 }} />
            )}
            {saving ? "Salvando..." : "Salvar"}
          </button>

          {!templateType && (
            <button
              onClick={handlePublish}
              disabled={isPublishing || saving}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 20px",
                background: "#16a34a",
                color: "white",
                border: "none",
                borderRadius: "5px",
                cursor: "pointer",
                fontSize: "13px",
                fontWeight: "700",
                opacity: isPublishing ? 0.5 : 1,
                boxShadow: "0 4px 12px rgba(22, 163, 74, 0.3)",
                transition: "all 0.2s",
              }}
            >
              {isPublishing ? (
                <Loader
                  style={{
                    width: 14,
                    height: 14,
                    animation: "spin 1s linear infinite",
                  }}
                />
              ) : (
                <LucideIcons.Upload style={{ width: 14, height: 14 }} />
              )}
              {isPublishing ? "Publicando..." : "Publicar"}
            </button>
          )}
          {!templateType && isLocalDev && (
            <button
              onClick={() => {
                if (!publishedDomain) {
                  showNotification("Publique a página primeiro para gerar a URL de preview.", "error");
                  return;
                }
                // Espelha a regra de nomeação do publishService.js: sem página "index" no
                // projeto, a página "home" é quem vira o index.html publicado.
                const hasIndexPage = (projectPages || []).some((p) => p.slug === "index");
                const fileName =
                  !page?.slug || page.slug === "index" || (!hasIndexPage && page.slug === "home")
                    ? "index.html"
                    : `${page.slug}.html`;
                window.open(`http://localhost:3001/preview/${publishedDomain}/${fileName}`, "_blank");
              }}
              title="Abre a página publicada localmente (localhost:3001) — só aparece rodando em localhost"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 20px",
                background: isDark ? "rgba(30,41,59,0.5)" : "#fff",
                color: "#16a34a",
                border: "1px solid #16a34a",
                borderRadius: "5px",
                cursor: "pointer",
                fontSize: "13px",
                fontWeight: "700",
                transition: "all 0.2s",
              }}
            >
              <LucideIcons.Eye style={{ width: 14, height: 14 }} />
              Preview
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div
        style={{
          display: "flex",
          flex: 1,
          overflow: "hidden",
          background: "var(--editor-bg-deep)",
        }}
      >
        {/* Vertical Navigation Bar */}
        <nav
          style={{
            width: "56px",
            flexShrink: 0,
            background: "var(--editor-bg-deep)",
            display: templateType === "popup" ? "none" : "flex",
            flexDirection: "column",
            alignItems: "center",
            padding: "16px 0",
            gap: "16px",
            zIndex: 40,
            borderRight: "1px solid var(--editor-bg-primary)",
          }}
        >
          <button
            onClick={() => {
              setActiveSidebarTab("sections");
              setSelectedSectionId(null);
            }}
            title="Árvore de Seções"
            style={{
              background:
                activeSidebarTab === "sections"
                  ? "var(--primary-color)"
                  : "transparent",
              color: activeSidebarTab === "sections" ? "white" : "var(--editor-text-main)",
              border: "none",
              borderRadius: "5px",
              width: "36px",
              height: "36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            <Layers style={{ width: 18, height: 18 }} />
          </button>

          <button
            onClick={() => {
              setActiveSidebarTab("add_standard");
              setSelectedSectionId(null);
            }}
            title="Seções Padrão"
            style={{
              background:
                activeSidebarTab === "add_standard"
                  ? "var(--primary-color)"
                  : "transparent",
              color: activeSidebarTab === "add_standard" ? "white" : "var(--editor-text-main)",
              border: "none",
              borderRadius: "5px",
              width: "36px",
              height: "36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            <Grid3X3 style={{ width: 18, height: 18 }} />
          </button>

          <button
            onClick={() => {
              setActiveSidebarTab("global_sections");
              setSelectedSectionId(null);
            }}
            title="Seções Globais"
            style={{
              background:
                activeSidebarTab === "global_sections"
                  ? "var(--primary-color)"
                  : "transparent",
              color: activeSidebarTab === "global_sections" ? "white" : "var(--editor-text-main)",
              border: "none",
              borderRadius: "5px",
              width: "36px",
              height: "36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            <LucideIcons.Bookmark style={{ width: 18, height: 18 }} />
          </button>

          {userActiveModules.includes("intermediario_creditos") && (
            <button
              onClick={() => {
                setActiveSidebarTab("add_module_intermediario_creditos");
                setSelectedSectionId(null);
              }}
              title="Módulo: Intermediário de Créditos"
              style={{
                background:
                  activeSidebarTab === "add_module_intermediario_creditos"
                    ? "#10b981"
                    : "transparent",
                color: activeSidebarTab === "add_module_intermediario_creditos" ? "white" : "#10b981",
                border: "1px solid #10b98133",
                borderRadius: "5px",
                width: "36px",
                height: "36px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                transition: "all 0.2s",
              }}
            >
              <Briefcase style={{ width: 18, height: 18 }} />
            </button>
          )}

          {!templateType && (
            <button
              onClick={() => setActiveSidebarTab("page")}
              title="Página"
              style={{
                background:
                  activeSidebarTab === "page"
                    ? "var(--primary-color)"
                    : "transparent",
                color: activeSidebarTab === "page" ? "white" : "var(--editor-text-main)",
                border: "none",
                borderRadius: "5px",
                width: "36px",
                height: "36px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                transition: "all 0.2s",
              }}
            >
              <FileText style={{ width: 18, height: 18 }} />
            </button>
          )}

          <button
            onClick={() => {
              setActiveSidebarTab("uploads");
              setSelectedSectionId(null);
            }}
            title="Uploads / Galeria de Imagens"
            style={{
              background:
                activeSidebarTab === "uploads"
                  ? "var(--primary-color)"
                  : "transparent",
              color: activeSidebarTab === "uploads" ? "white" : "var(--editor-text-main)",
              border: "none",
              borderRadius: "5px",
              width: "36px",
              height: "36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            <LucideImage style={{ width: 18, height: 18 }} />
          </button>

        </nav>

        {/* Left Sidebar Content */}
        <aside
          style={{
            width: `${sidebarWidth}px`,
            flexShrink: 0,
            background: "var(--editor-bg-secondary)",
            borderRight: "1px solid var(--editor-bg-primary)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            position: "relative",
          }}
        >
          {activeSidebarTab === "sections" ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                height: "100%",
                overflow: "hidden",
              }}
            >
              {/* Layer Search Bar removed per user request */}

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                  overflow: "auto",
                  padding: "12px",
                }}
              >
                {/* Section List + Add Button */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "12px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      color: "var(--editor-text-secondary)",
                    }}
                  >
                    Seções ({sections.length})
                  </span>

                  <div style={{ display: "flex", gap: "8px", marginLeft: "auto", marginRight: "12px" }}>
                    <button
                      onClick={() => {
                        const all = {};
                        sections.forEach((s) => (all[s.id] = true));
                        setExpandedSections(all);
                      }}
                      title="Expandir Tudo"
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "var(--editor-text-secondary)",
                        padding: "4px",
                        display: "flex",
                        alignItems: "center",
                      }}
                    >
                      <LucideIcons.ChevronsUpDown size={14} />
                    </button>
                    <button
                      onClick={() => setExpandedSections({})}
                      title="Recolher Tudo"
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "var(--editor-text-secondary)",
                        padding: "4px",
                        display: "flex",
                        alignItems: "center",
                      }}
                    >
                      <LucideIcons.ChevronsDownUp size={14} />
                    </button>
                  </div>
                  <button
                    onClick={() => setActiveSidebarTab("add_standard")}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "6px 12px",
                      fontSize: "11px",
                      fontWeight: "800",
                      background: "var(--primary-color)",
                      color: "white",
                      border: "none",
                      borderRadius: "5px",
                      cursor: "pointer",
                      boxShadow:
                        "0 4px 6px rgba(var(--primary-color-rgb), 0.2)",
                    }}
                  >
                    <Plus style={{ width: 12, height: 12 }} /> Adicionar
                  </button>
                </div>

                {/* Popup Dimensions Panel */}
                {templateType === "popup" && (
                  <div
                    style={{
                      background: "var(--editor-bg-secondary)",
                      borderRadius: "5px",
                      padding: "12px",
                      marginBottom: "12px",
                      border: "1px solid var(--editor-border)",
                    }}
                  >
                    <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>
                      Dimensões do Popup
                    </div>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: "11px", color: "var(--editor-text-secondary)", display: "block", marginBottom: "4px" }}>Largura (px)</label>
                        <input
                          type="number"
                          value={popupWidth}
                          onChange={(e) => { setPopupWidth(Number(e.target.value) || 600); setHasChanges(true); }}
                          min={200}
                          max={1400}
                          style={{ width: "100%", padding: "6px 8px", fontSize: "13px", background: "var(--editor-bg-primary)", border: "1.5px solid var(--editor-border)", borderRadius: "5px", color: "var(--editor-text-main)", outline: "none" }}
                        />
                      </div>
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: "11px", color: "var(--editor-text-secondary)", display: "block", marginBottom: "4px" }}>Altura (px)</label>
                        <input
                          type="number"
                          value={popupHeight}
                          onChange={(e) => { setPopupHeight(Number(e.target.value) || 400); setHasChanges(true); }}
                          min={100}
                          max={1000}
                          style={{ width: "100%", padding: "6px 8px", fontSize: "13px", background: "var(--editor-bg-primary)", border: "1.5px solid var(--editor-border)", borderRadius: "5px", color: "var(--editor-text-main)", outline: "none" }}
                        />
                      </div>
                    </div>

                    <div style={{ marginTop: "14px", borderTop: "1px dashed var(--editor-border)", paddingTop: "12px" }}>
                      <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>
                        Fundo do Popup
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        <ColorInput
                          presets={projectColors}
                          label="Cor do Fundo"
                          value={popupBgColor}
                          onChange={(v) => { setPopupBgColor(v); setHasChanges(true); }}
                        />
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                            <label style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>Transparência</label>
                            <span style={{ fontSize: "11px", fontWeight: "600", color: "var(--editor-text-main)" }}>{100 - popupBgOpacity}%</span>
                          </div>
                          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              step="1"
                              value={100 - popupBgOpacity}
                              onChange={(e) => { setPopupBgOpacity(100 - Number(e.target.value)); setHasChanges(true); }}
                              style={{ flex: 1, accentColor: "var(--primary-color)" }}
                            />
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={100 - popupBgOpacity}
                              onChange={(e) => {
                                const val = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                                setPopupBgOpacity(100 - val);
                                setHasChanges(true);
                              }}
                              style={{
                                width: "50px",
                                padding: "4px",
                                fontSize: "12px",
                                background: "var(--editor-bg-primary)",
                                border: "1.5px solid var(--editor-border)",
                                borderRadius: "5px",
                                color: "var(--editor-text-main)",
                                outline: "none",
                                textAlign: "center"
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Add Panel */}
                {showAddPanel && (
                  <div
                    style={{
                      background: "var(--editor-bg-secondary)",
                      borderRadius: "5px",
                      padding: "8px",
                      marginBottom: "8px",
                      border: "1px solid var(--editor-border)",
                    }}
                  >
                    {Object.entries(SECTION_TEMPLATES)
                      .filter(([type]) => {
                        const isHeaderTemplate =
                          templateType === "header" || page?.type === "header";
                        const isFooterTemplate =
                          templateType === "footer" || page?.type === "footer";
                        const isSinglePost =
                          templateType === "single_post" || page?.type === "single_post";
                        const isPopupTemplate =
                          templateType === "popup" || page?.type === "popup";
                        const isSingleProduct =
                          templateType === "single_product" || page?.type === "single_product";

                        if (isHeaderTemplate)
                          return type === "top_bar" || type === "navbar" || type === "store_header";
                        if (isFooterTemplate) return type === "custom_footer" || type === "rich_text";
                        if (isSingleProduct)
                          return type !== "top_bar" && type !== "navbar" && type !== "store_header" && type !== "custom_footer" && type !== "article";
                        if (isSinglePost)
                          return type !== "top_bar" && type !== "navbar" && type !== "store_header" && type !== "custom_footer" && type !== "product_detail";
                        if (isPopupTemplate)
                          return type === "rich_text";

                        // Regular pages: show everything EXCEPT header/footer pieces, article and product_detail
                        return (
                          type !== "top_bar" &&
                          type !== "navbar" &&
                          type !== "store_header" &&
                          type !== "custom_footer" &&
                          type !== "article" &&
                          type !== "product_detail"
                        );
                      })
                      .map(([type, tmpl]) => (
                        <button
                          key={type}
                          onClick={() => addSection(type)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            width: "100%",
                            padding: "10px 12px",
                            background: "var(--editor-bg-primary)",
                            border: "1px solid var(--editor-border)",
                            borderRadius: "5px",
                            cursor: "pointer",
                            fontSize: "13px",
                            fontWeight: "500",
                            color: "var(--editor-text-main)",
                            marginBottom: "4px",
                            transition: "all 0.15s",
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.borderColor =
                              "var(--primary-color)";
                            e.currentTarget.style.background = "var(--editor-border)";
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.borderColor = "var(--editor-border)";
                            e.currentTarget.style.background = "var(--editor-bg-primary)";
                          }}
                        >
                          {(() => {
                            const IconComp =
                              LucideIcons[tmpl.icon] || LucideIcons.Square;
                            return (
                              <IconComp
                                size={18}
                                strokeWidth={2}
                                style={{ color: "var(--primary-color)" }}
                              />
                            );
                          })()}
                          {tmpl.label}
                        </button>
                      ))}
                  </div>
                )}

                {/* Section list for reorder/select */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "2px",
                  }}
                >
                  {sections
                    .filter((s) => {
                      if (!layerSearch) return true;
                      const name = (
                        s.customName ||
                        s.data.title ||
                        s.type
                      ).toLowerCase();
                      return name.includes(layerSearch.toLowerCase());
                    })
                    .map((s, idx) => {
                      const isExpanded = expandedSections[s.id];
                      const isSelected = s.id === selectedSectionId;

                      // Determine elements to show in the tree
                      const treeElements = [];
                      const isContactImageMode = s.type === "contact_form" && s.data.contactViewMode === "image";
                      if (s.type === "header" || s.type === "contact_form") {
                        if (!isContactImageMode) {
                          treeElements.push({
                            type: "text",
                            label: "Mini Título",
                            key: "miniTitle",
                          });
                          treeElements.push({
                            type: "text",
                            label: "Título",
                            key: "title",
                          });
                          treeElements.push({
                            type: "text",
                            label: "Descrição",
                            key: "description",
                          });
                          treeElements.push({
                            type: "list",
                            label: `Itens (${(s.data.heroItems || []).length})`,
                            key: "heroItems",
                          });
                          treeElements.push({
                            type: "button",
                            label: "Botão CTA 01",
                            key: "ctaText",
                          });
                        }
                        if (s.type === "header") {
                          treeElements.push({
                            type: "button",
                            label: "Botão CTA 02",
                            key: "cta2Text",
                          });
                          treeElements.push({
                            type: "media",
                            label: "Imagem",
                            key: "imageUrl",
                          });
                        } else {
                          treeElements.push({
                            type: "form",
                            label: "Formulário",
                            key: "formId",
                          });
                          if (isContactImageMode) {
                            treeElements.push({
                              type: "media",
                              label: "Imagem",
                              key: "imageUrl",
                            });
                          }
                        }
                      } else {
                        if (s.data.miniTitle !== undefined)
                          treeElements.push({
                            type: "text",
                            label: "Mini Título",
                            key: "miniTitle",
                          });
                        if (s.data.title !== undefined)
                          treeElements.push({
                            type: "text",
                            label: "Título",
                            key: "title",
                          });
                        if (
                          s.data.description !== undefined ||
                          s.data.subtitle !== undefined
                        )
                          treeElements.push({
                            type: "text",
                            label: "Descrição",
                            key:
                              s.data.description !== undefined
                                ? "description"
                                : "subtitle",
                          });
                        if (s.data.ctaText !== undefined)
                          treeElements.push({
                            type: "button",
                            label: "Botão Principal",
                            key: "ctaText",
                          });
                        if (s.data.imageUrl !== undefined && s.type !== "faq")
                          treeElements.push({
                            type: "media",
                            label: "Imagem",
                            key: "imageUrl",
                          });
                        if (s.data.cards)
                          treeElements.push({
                            type: "list",
                            label:
                              s.type === "divided_services"
                                ? `Destaques (${s.data.cards.length})`
                                : `Serviços (${s.data.cards.length})`,
                            key: "cards",
                          });
                        if (s.data.items)
                          treeElements.push({
                            type: "list",
                            label: s.type === "faq" ? `Perguntas (${s.data.items.length})` : `Listas (${s.data.items.length})`,
                            key: "items",
                          });
                        if (s.type === "navbar") {
                          treeElements.push({ type: "nav", key: "menuId", label: "Menu Principal" });
                          treeElements.push({ type: "media", key: "logoUrl", label: "Logotipo" });
                          treeElements.push({ type: "button", key: "navBtn1Text", label: "Botão CTA 1" });
                          treeElements.push({ type: "button", key: "navBtn2Text", label: "Botão CTA 2" });
                        }
                        if (s.type === "store_header") {
                          treeElements.push({ type: "media", key: "logoUrl", label: "Logotipo" });
                          treeElements.push({ type: "store-search", key: "showSearch", label: "Barra de Pesquisa" });
                          treeElements.push({ type: "store-categories", key: "showCategories", label: "Categorias" });
                          treeElements.push({ type: "store-auth", key: "showAuth", label: "Cadastrar / Entrar" });
                          treeElements.push({ type: "store-cart", key: "showCart", label: "Cesta" });
                          treeElements.push({ type: "store-cep-check", key: "showCepCheck", label: "Verificar CEP" });
                        }
                        if (s.data.testimonials && s.type !== "gallery" && s.type !== "bancos" && s.type !== "carrocel_imagens")
                          treeElements.push({
                            type: "list",
                            label: `Depoimentos (${s.data.testimonials.length})`,
                            key: "testimonials",
                          });
                        if (s.data.images)
                          treeElements.push({
                            type: "list",
                            label: `Imagens (${s.data.images.length})`,
                            key: "images",
                          });
                        if (s.data.posts !== undefined)
                          treeElements.push({
                            type: "list",
                            label: "Artigos",
                            key: "posts",
                          });
                        if (s.data.content !== undefined)
                          treeElements.push({
                            type: "richtext",
                            label: "Texto",
                            key: "content",
                          });
                        if (s.type === "article") {
                          treeElements.length = 0;
                          treeElements.push({ type: "media", key: "imageUrl", label: "Imagem" });
                          treeElements.push({ type: "text", key: "title", label: "Título" });
                          treeElements.push({ type: "richtext", key: "content", label: "Texto" });
                          treeElements.push({ type: "info", key: "info", label: "Informações" });
                        }
                        if (s.type === "store_virtual") {
                          treeElements.length = 0;
                          treeElements.push({ type: "store-product-card", key: "productCard", label: "Card do Produto" });
                        }
                        if (s.type === "product_detail") {
                          treeElements.length = 0;
                          treeElements.push({ type: "media", key: "imageUrl", label: "Imagem (exemplo)" });
                          treeElements.push({ type: "text", key: "title", label: "Título (exemplo)" });
                          treeElements.push({ type: "richtext", key: "content", label: "Descrição (exemplo)" });
                          treeElements.push({ type: "info", key: "info", label: "Informações" });
                        }
                        if (s.type === "custom_footer") {
                          treeElements.length = 0;
                          // Estrutura fixa: info (índice 0) + 3 colunas de links (índices 1, 2, 3)
                          treeElements.push({ type: "footer-col", key: "fc-logo",    label: "Logotipo",      colIndex: 0, colField: "logoUrl" });
                          treeElements.push({ type: "footer-col", key: "fc-about",   label: "Sobre",         colIndex: 0, colField: "description" });
                          treeElements.push({ type: "footer-col", key: "fc-socials", label: "Redes Sociais", colIndex: 0, colField: "socials" });
                          treeElements.push({ type: "footer-col", key: "fc-col1", label: "Coluna 01", colIndex: 1, colField: "items" });
                          treeElements.push({ type: "footer-col", key: "fc-col2", label: "Coluna 02", colIndex: 2, colField: "items" });
                          treeElements.push({ type: "footer-col", key: "fc-col3", label: "Coluna 03", colIndex: 3, colField: "items" });
                        }
                      }

                      return (
                        <div key={s.id} style={{ marginBottom: "2px" }}>
                          <div
                            onClick={() => {
                              setSelectedSectionId(s.id);
                              setSelectedElement(null);
                              if (!USE_FLOATING_EDITOR)
                                setActiveSidebarTab("sections_edit");
                              scrollToSection(s.id);
                            }}
                            onContextMenu={(e) => {
                              if (s.type === "header_group" || s.type === "footer_group") return;
                              e.preventDefault();
                              setSelectedSectionId(s.id);
                              setSelectedElement(null);
                              setSectionContextMenu({ x: e.clientX, y: e.clientY, sectionId: s.id });
                            }}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                              padding: "8px 10px",
                              borderRadius: "5px",
                              cursor: "pointer",
                              fontSize: "13px",
                              fontWeight:
                                isSelected && !selectedElement ? "700" : "500",
                              background:
                                isSelected && !selectedElement
                                  ? "var(--editor-bg-primary)"
                                  : "transparent",
                              color:
                                isSelected && !selectedElement
                                  ? "var(--primary-color)"
                                  : "var(--editor-text-secondary)",
                              transition: "all 0.1s",
                              position: "relative",
                            }}
                            onMouseOver={(e) => {
                              if (!isSelected || selectedElement)
                                e.currentTarget.style.background = "var(--editor-bg-primary)88";
                            }}
                            onMouseOut={(e) => {
                              if (!isSelected || selectedElement)
                                e.currentTarget.style.background =
                                  "transparent";
                            }}
                          >
                            {s.type !== "header_group" && s.type !== "footer_group" ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleSectionExpaned(s.id);
                              }}
                              style={{
                                border: "none",
                                background: "none",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                padding: 0,
                              }}
                            >
                              <ChevronDown
                                style={{
                                  width: 14,
                                  height: 14,
                                  color: "var(--editor-text-secondary)",
                                  transform: isExpanded
                                    ? "rotate(0deg)"
                                    : "rotate(-90deg)",
                                  transition: "transform 0.2s",
                                  flexShrink: 0,
                                }}
                              />
                            </button>
                            ) : (
                              <span style={{ width: 14, flexShrink: 0, display: 'inline-block' }} />
                            )}

                            {(() => {
                              const IconComp =
                                LucideIcons[SECTION_TEMPLATES[s.type]?.icon] ||
                                LucideIcons.Square;
                              return (
                                <IconComp
                                  size={16}
                                  strokeWidth={2}
                                  style={{
                                    flexShrink: 0,
                                    color:
                                      isSelected && !selectedElement
                                        ? "var(--primary-color)"
                                        : "#64748b",
                                    opacity: 0.8,
                                  }}
                                />
                              );
                            })()}
                            <span
                              style={{
                                flex: 1,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {s.customName ||
                                s.data.title ||
                                s.data.miniTitle ||
                                SECTION_TEMPLATES[s.type]?.label}
                            </span>

                            <div
                              style={{
                                display: "flex",
                                gap: "6px",
                                alignItems: "center",
                                marginLeft: "auto",
                                marginRight: "8px",
                              }}
                            >
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateSectionData(
                                    s.id,
                                    "hideSection",
                                    !s.data.hideSection,
                                  );
                                }}
                                title="Visibilidade Geral"
                                style={{
                                  border: "none",
                                  background: "none",
                                  cursor: "pointer",
                                  padding: 0,
                                  display: "flex",
                                  alignItems: "center",
                                }}
                              >
                                {s.data.hideSection ? (
                                  <EyeOff size={16} color="#ef4444" />
                                ) : (
                                  <Eye size={16} color="#64748b" />
                                )}
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateSectionStyle(
                                    s.id,
                                    "hideOnDesktop",
                                    !s.style?.hideOnDesktop,
                                  );
                                }}
                                title="Visibilidade Desktop"
                                style={{
                                  border: "none",
                                  background: "none",
                                  cursor: "pointer",
                                  padding: 0,
                                  display: "flex",
                                  alignItems: "center",
                                }}
                              >
                                {s.style?.hideOnDesktop ? (
                                  <Monitor size={16} color="#ef4444" />
                                ) : (
                                  <Monitor size={16} color="#64748b" />
                                )}
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateSectionStyle(
                                    s.id,
                                    "hideOnMobile",
                                    !s.style?.hideOnMobile,
                                  );
                                }}
                                title="Visibilidade Mobile"
                                style={{
                                  border: "none",
                                  background: "none",
                                  cursor: "pointer",
                                  padding: 0,
                                  display: "flex",
                                  alignItems: "center",
                                }}
                              >
                                {s.style?.hideOnMobile ? (
                                  <Smartphone size={16} color="#ef4444" />
                                ) : (
                                  <Smartphone size={16} color="#64748b" />
                                )}
                              </button>
                            </div>

                            {isSelected && (
                              <div
                                style={{
                                  display: "flex",
                                  gap: "4px",
                                  alignItems: "center",
                                }}
                              >
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveSection(s.id, -1);
                                  }}
                                  disabled={idx === 0}
                                  style={{
                                    padding: "2px",
                                    background: "none",
                                    border: "none",
                                    cursor: "pointer",
                                    opacity: idx === 0 ? 0 : 1,
                                  }}
                                >
                                  <ChevronUp
                                    style={{
                                      width: 14,
                                      height: 14,
                                      color: "var(--primary-color)",
                                    }}
                                  />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveSection(s.id, 1);
                                  }}
                                  disabled={idx === sections.length - 1}
                                  style={{
                                    padding: "2px",
                                    background: "none",
                                    border: "none",
                                    cursor: "pointer",
                                    opacity:
                                      idx === sections.length - 1 ? 0 : 1,
                                  }}
                                >
                                  <ChevronDown
                                    style={{
                                      width: 14,
                                      height: 14,
                                      color: "var(--primary-color)",
                                    }}
                                  />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Expansion for Elements */}
                          {isExpanded && treeElements.length > 0 && (
                            <div
                              style={{
                                marginLeft: "28px",
                                borderLeft: "1px solid var(--editor-bg-primary)",
                                marginTop: "2px",
                                marginBottom: "4px",
                              }}
                            >
                              {treeElements.map((el) => {
                                const isElSelected =
                                  isSelected && selectedElement?.key === el.key;
                                return (
                                  <div
                                    key={el.key}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedSectionId(s.id);
                                      setSelectedElement(el);
                                      if (!USE_FLOATING_EDITOR)
                                        setActiveSidebarTab("sections_edit");
                                      scrollToSection(s.id);
                                    }}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "10px",
                                      padding: "6px 12px",
                                      fontSize: "12px",
                                      fontWeight: isElSelected ? "700" : "500",
                                      color: isElSelected
                                        ? "var(--primary-color)"
                                        : "#64748b",
                                      background: isElSelected
                                        ? "var(--editor-bg-primary)"
                                        : "transparent",
                                      cursor: "pointer",
                                      borderRadius: "5px",
                                      transition: "all 0.15s",
                                    }}
                                    onMouseOver={(e) => {
                                      if (!isElSelected)
                                        e.currentTarget.style.background =
                                          "var(--editor-bg-primary)88";
                                    }}
                                    onMouseOut={(e) => {
                                      if (!isElSelected)
                                        e.currentTarget.style.background =
                                          "transparent";
                                    }}
                                  >
                                    {el.type === "text" && <Type size={12} />}
                                    {el.type === "richtext" && <Type size={12} />}
                                    {el.type === "button" && (
                                      <MousePointer2 size={12} />
                                    )}
                                    {el.type === "media" && (
                                      <ImageIcon size={12} />
                                    )}
                                    {el.type === "list" && <List size={12} />}
                                    {el.type === "store-search" && <Search size={12} />}
                                    {el.type === "store-categories" && <Grid3X3 size={12} />}
                                    {el.type === "store-auth" && <User size={12} />}
                                    {el.type === "store-cart" && <ShoppingBag size={12} />}
                                    {el.type === "store-cep-check" && <MapPin size={12} />}
                                    {el.type === "nav" && <Navigation size={12} />}
                                    {el.type === "form" && <FileText size={12} />}
                                    {el.type === "info" && <Info size={12} />}
                                    {el.type === "footer-col" && el.colField === "logoUrl"     && <ImageIcon size={12} />}
                                    {el.type === "footer-col" && el.colField === "description" && <Type size={12} />}
                                    {el.type === "footer-col" && el.colField === "content"     && <Type size={12} />}
                                    {el.type === "footer-col" && el.colField === "socials"     && <Globe size={12} />}
                                    {el.type === "footer-col" && el.colField === "items"       && <List size={12} />}
                                    {el.type === "footer-col" && el.colField === "menuId"      && <Navigation size={12} />}
                                    <span style={{ flex: 1 }}>{el.label}</span>

                                    {el.key !== "items" &&
                                      el.key !== "cards" &&
                                      el.key !== "testimonials" &&
                                      el.key !== "images" &&
                                      el.key !== "posts" &&
                                      el.key !== "content" &&
                                      el.key !== "info" &&
                                      !(s.type === "store_header" && el.key === "logoUrl") && (
                                      <div
                                        style={{
                                          display: "flex",
                                          gap: "6px",
                                          alignItems: "center",
                                          marginLeft: "auto",
                                        }}
                                      >
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const isStoreToggleEl = ["store-search", "store-categories", "store-auth", "store-cart", "store-cep-check"].includes(el.type);
                                            if (isStoreToggleEl) {
                                              updateSectionData(s.id, el.key, s.data[el.key] === false);
                                            } else {
                                              updateSectionData(
                                                s.id,
                                                `hide${el.key.charAt(0).toUpperCase() + el.key.slice(1)}`,
                                                !s.data[
                                                  `hide${el.key.charAt(0).toUpperCase() + el.key.slice(1)}`
                                                ],
                                              );
                                            }
                                          }}
                                          title="Visibilidade Geral"
                                          style={{
                                            border: "none",
                                            background: "none",
                                            cursor: "pointer",
                                            padding: 0,
                                            display: "flex",
                                            alignItems: "center",
                                          }}
                                        >
                                          {(["store-search", "store-categories", "store-auth", "store-cart", "store-cep-check"].includes(el.type)
                                            ? s.data[el.key] === false
                                            : s.data[`hide${el.key.charAt(0).toUpperCase() + el.key.slice(1)}`]
                                          ) ? (
                                            <EyeOff size={14} color="#ef4444" />
                                          ) : (
                                            <Eye size={14} color="#64748b" />
                                          )}
                                        </button>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            updateSectionStyle(
                                              s.id,
                                              `hideOnDesktop${el.key.charAt(0).toUpperCase() + el.key.slice(1)}`,
                                              !s.style?.[
                                                `hideOnDesktop${el.key.charAt(0).toUpperCase() + el.key.slice(1)}`
                                              ],
                                            );
                                          }}
                                          title="Visibilidade Desktop"
                                          style={{
                                            border: "none",
                                            background: "none",
                                            cursor: "pointer",
                                            padding: 0,
                                            display: "flex",
                                            alignItems: "center",
                                          }}
                                        >
                                          {s.style?.[
                                            `hideOnDesktop${el.key.charAt(0).toUpperCase() + el.key.slice(1)}`
                                          ] ? (
                                            <Monitor
                                              size={14}
                                              color="#ef4444"
                                            />
                                          ) : (
                                            <Monitor
                                              size={14}
                                              color="#64748b"
                                            />
                                          )}
                                        </button>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            updateSectionStyle(
                                              s.id,
                                              `hideOnMobile${el.key.charAt(0).toUpperCase() + el.key.slice(1)}`,
                                              !s.style?.[
                                                `hideOnMobile${el.key.charAt(0).toUpperCase() + el.key.slice(1)}`
                                              ],
                                            );
                                          }}
                                          title="Visibilidade Mobile"
                                          style={{
                                            border: "none",
                                            background: "none",
                                            cursor: "pointer",
                                            padding: 0,
                                            display: "flex",
                                            alignItems: "center",
                                          }}
                                        >
                                          {s.style?.[
                                            `hideOnMobile${el.key.charAt(0).toUpperCase() + el.key.slice(1)}`
                                          ] ? (
                                            <Smartphone
                                              size={14}
                                              color="#ef4444"
                                            />
                                          ) : (
                                            <Smartphone
                                              size={14}
                                              color="#64748b"
                                            />
                                          )}
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          ) : activeSidebarTab === "add_standard" ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                height: "100%",
                background: "var(--editor-bg-deep)",
              }}
            >
              <div
                style={{
                  padding: "20px",
                  borderBottom: "1px solid var(--editor-border)",
                  background: "var(--editor-bg-secondary)",
                }}
              >
                <h3
                  style={{
                    fontSize: "16px",
                    fontWeight: "700",
                    color: "var(--editor-text-main)",
                    marginBottom: "4px",
                  }}
                >
                  Adicionar Seção
                </h3>
                <p style={{ fontSize: "12px", color: "var(--editor-text-secondary)" }}>
                  Clique em uma seção padrão para adicioná-la à sua página.
                </p>
              </div>
              <div style={{ padding: "16px", flex: 1, overflow: "auto" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {Object.entries(SECTION_TEMPLATES)
                    .filter(([type]) => {
                      const isHeaderTemplate =
                        templateType === "header" || page?.type === "header";
                      const isFooterTemplate =
                        templateType === "footer" || page?.type === "footer";
                      const isSinglePost =
                        templateType === "single_post" || page?.type === "single_post";
                      const isPopupTemplate =
                        templateType === "popup" || page?.type === "popup";
                      const isSingleProduct =
                        templateType === "single_product" || page?.type === "single_product";

                      if (type === "bancos") return false;

                      if (isHeaderTemplate)
                        return type === "top_bar" || type === "navbar" || type === "store_header";
                      if (isFooterTemplate) return type === "custom_footer" || type === "rich_text";
                      if (isSingleProduct)
                        return type !== "top_bar" && type !== "navbar" && type !== "store_header" && type !== "custom_footer" && type !== "article";
                      if (isSinglePost)
                        return type !== "top_bar" && type !== "navbar" && type !== "store_header" && type !== "custom_footer" && type !== "product_detail";
                      if (isPopupTemplate)
                        return type === "rich_text";

                      return (
                        type !== "top_bar" &&
                        type !== "navbar" &&
                        type !== "store_header" &&
                        type !== "custom_footer" &&
                        type !== "article" &&
                        type !== "product_detail"
                      );
                    })
                    .map(([type, tmpl]) => {
                      const IconComp = LucideIcons[tmpl.icon] || LucideIcons.Square;
                      return (
                        <button
                          key={type}
                          onClick={() => {
                            addSection(type);
                            setActiveSidebarTab("sections");
                          }}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            width: "100%",
                            padding: "12px 16px",
                            background: "var(--editor-bg-secondary)",
                            border: "1px solid var(--editor-border)",
                            borderRadius: "5px",
                            cursor: "pointer",
                            fontSize: "13px",
                            fontWeight: "600",
                            color: "var(--editor-text-main)",
                            transition: "all 0.2s ease",
                            textAlign: "left",
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.borderColor = "var(--primary-color)";
                            e.currentTarget.style.transform = "translateY(-1px)";
                            e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.borderColor = "var(--editor-border)";
                            e.currentTarget.style.transform = "translateY(0)";
                            e.currentTarget.style.boxShadow = "none";
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              width: "32px",
                              height: "32px",
                              borderRadius: "5px",
                              background: "rgba(var(--primary-color-rgb), 0.1)",
                              color: "var(--primary-color)",
                              flexShrink: 0,
                            }}
                          >
                            <IconComp size={18} strokeWidth={2} />
                          </div>
                          <span style={{ flex: 1 }}>{tmpl.label}</span>
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>
          ) : activeSidebarTab === "global_sections" ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                height: "100%",
                background: "var(--editor-bg-deep)",
              }}
            >
              <div
                style={{
                  padding: "20px",
                  borderBottom: "1px solid var(--editor-border)",
                  background: "var(--editor-bg-secondary)",
                }}
              >
                <h3
                  style={{
                    fontSize: "16px",
                    fontWeight: "700",
                    color: "var(--editor-text-main)",
                    marginBottom: "4px",
                  }}
                >
                  Seções Globais
                </h3>
                <p style={{ fontSize: "12px", color: "var(--editor-text-secondary)" }}>
                  Seções salvas ficam disponíveis em todas as páginas deste projeto. Clique com o botão direito em uma seção pra salvá-la aqui.
                </p>
              </div>
              <div style={{ padding: "16px", flex: 1, overflow: "auto" }}>
                {globalSections.length === 0 ? (
                  <div
                    style={{
                      padding: "40px 20px",
                      textAlign: "center",
                      color: "var(--editor-text-secondary)",
                    }}
                  >
                    <LucideIcons.Bookmark
                      style={{ width: 32, height: 32, margin: "0 auto 12px", opacity: 0.3 }}
                    />
                    <p style={{ fontSize: "13px", lineHeight: "1.5" }}>
                      Nenhuma Seção Global ainda.
                      <br />
                      Clique com o botão direito em uma seção na aba{" "}
                      <LucideIcons.Layers style={{ width: 12, height: 12, display: "inline", verticalAlign: "-1px" }} />{" "}
                      e escolha "Salvar como Seção Global".
                    </p>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {globalSections.map((g) => {
                      const IconComp = LucideIcons[SECTION_TEMPLATES[g.type]?.icon] || LucideIcons.Square;
                      return (
                        <div
                          key={g.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            width: "100%",
                            padding: "10px 10px 10px 16px",
                            background: "var(--editor-bg-secondary)",
                            border: "1px solid var(--editor-border)",
                            borderRadius: "5px",
                            transition: "all 0.2s ease",
                          }}
                        >
                          <button
                            onClick={() => {
                              addGlobalSectionToPage(g);
                              setActiveSidebarTab("sections");
                            }}
                            title={`Adicionar "${g.name}" à página`}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "12px",
                              flex: 1,
                              minWidth: 0,
                              background: "none",
                              border: "none",
                              cursor: "pointer",
                              fontSize: "13px",
                              fontWeight: "600",
                              color: "var(--editor-text-main)",
                              textAlign: "left",
                              padding: 0,
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                width: "32px",
                                height: "32px",
                                borderRadius: "5px",
                                background: "rgba(var(--primary-color-rgb), 0.1)",
                                color: "var(--primary-color)",
                                flexShrink: 0,
                              }}
                            >
                              <IconComp size={18} strokeWidth={2} />
                            </div>
                            <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {g.name}
                            </span>
                          </button>
                          <button
                            onClick={() => deleteGlobalSection(g.id, g.name)}
                            title="Excluir Seção Global"
                            style={{
                              background: "none",
                              border: "none",
                              cursor: "pointer",
                              color: "var(--editor-text-secondary)",
                              padding: "6px",
                              display: "flex",
                              alignItems: "center",
                              flexShrink: 0,
                            }}
                            onMouseOver={(e) => (e.currentTarget.style.color = "#ef4444")}
                            onMouseOut={(e) => (e.currentTarget.style.color = "var(--editor-text-secondary)")}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : activeSidebarTab === "add_module_intermediario_creditos" ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                height: "100%",
                background: "var(--editor-bg-deep)",
              }}
            >
              <div
                style={{
                  padding: "20px",
                  borderBottom: "1px solid var(--editor-border)",
                  background: "var(--editor-bg-secondary)",
                }}
              >
                <h3
                  style={{
                    fontSize: "16px",
                    fontWeight: "700",
                    color: "var(--editor-text-main)",
                    marginBottom: "4px",
                  }}
                >
                  Módulo: Intermediário de Créditos
                </h3>
                <p style={{ fontSize: "12px", color: "var(--editor-text-secondary)" }}>
                  Adicione seções exclusivas do módulo ativo à sua página.
                </p>
              </div>
              <div style={{ padding: "16px", flex: 1, overflow: "auto" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {[
                    {
                      type: "bancos",
                      label: "Bancos (Parceiros)",
                      description: "Exiba uma lista horizontal de logotipos dos bancos parceiros.",
                      icon: LucideIcons.Briefcase
                    }
                  ].map((item) => {
                    const IconComp = item.icon;
                    return (
                      <button
                        key={item.type}
                        onClick={() => {
                          addSection(item.type);
                          setActiveSidebarTab("sections");
                        }}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: "12px",
                          width: "100%",
                          padding: "16px",
                          background: "var(--editor-bg-secondary)",
                          border: "1px solid var(--editor-border)",
                          borderRadius: "5px",
                          cursor: "pointer",
                          color: "var(--editor-text-main)",
                          transition: "all 0.2s ease",
                          textAlign: "left",
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.borderColor = "var(--primary-color)";
                          e.currentTarget.style.transform = "translateY(-2px)";
                          e.currentTarget.style.boxShadow = "0 6px 16px rgba(0,0,0,0.12)";
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.borderColor = "var(--editor-border)";
                          e.currentTarget.style.transform = "translateY(0)";
                          e.currentTarget.style.boxShadow = "none";
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "36px",
                            height: "36px",
                            borderRadius: "5px",
                            background: "rgba(16, 185, 129, 0.1)",
                            color: "#10b981",
                            flexShrink: 0,
                          }}
                        >
                          <IconComp size={20} strokeWidth={2} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: "14px", fontWeight: "700", marginBottom: "4px" }}>
                            {item.label}
                          </div>
                          <div style={{ fontSize: "11px", color: "var(--editor-text-secondary)", lineHeight: "1.4" }}>
                            {item.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : activeSidebarTab === "sections_edit" && !USE_FLOATING_EDITOR ? (
            renderEditPanel()
          ) : activeSidebarTab === "uploads" ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                height: "100%",
                background: "var(--editor-bg-deep)",
              }}
            >
              <div
                style={{
                  padding: "20px",
                  borderBottom: "1px solid var(--editor-border)",
                  background: "var(--editor-bg-secondary)",
                }}
              >
                <h3
                  style={{
                    fontSize: "16px",
                    fontWeight: "700",
                    color: "var(--editor-text-main)",
                    marginBottom: "4px",
                  }}
                >
                  Galeria de Imagens
                </h3>
                <p style={{ fontSize: "12px", color: "var(--editor-text-secondary)" }}>
                  Faça upload e gerencie os ficheiros do seu projeto.
                </p>
              </div>
              <div style={{ padding: "20px", flex: 1, overflow: "auto" }}>
                <MediaGallery
                  projectId={projectId}
                  allowFolderSelection={true}
                  selectMode={false}
                  gridCols="grid-cols-3"
                  mediaMetadata={mediaMetadata}
                  onMetadataChange={setMediaMetadata}
                />
              </div>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                height: "100%",
                background: "var(--editor-bg-deep)",
              }}
            >
              <div
                style={{
                  padding: "20px",
                  borderBottom: "1px solid var(--editor-border)",
                  background: "var(--editor-bg-secondary)",
                }}
              >
                <h3
                  style={{
                    fontSize: "16px",
                    fontWeight: "700",
                    color: "var(--editor-text-main)",
                    marginBottom: "4px",
                  }}
                >
                  Configurações da Página
                </h3>
                <p style={{ fontSize: "12px", color: "var(--editor-text-secondary)" }}>
                  Gerencie as informações básicas desta página.
                </p>
              </div>
              <div style={{ padding: "16px", flex: 1, overflow: "auto" }}>
                {/* Tabs */}
                <div style={{ display: "flex", gap: "4px", marginBottom: "16px", background: "var(--editor-bg-secondary)", borderRadius: "5px", padding: "4px" }}>
                  {[
                    { id: "basico", label: "Básico" },
                    { id: "social", label: "Social" },
                    { id: "avancado", label: "Avançado" },
                    { id: "scripts", label: "Scripts" },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setSeoActiveTab(tab.id)}
                      style={{ flex: 1, padding: "6px 0", fontSize: "12px", fontWeight: seoActiveTab === tab.id ? "700" : "500", background: seoActiveTab === tab.id ? "var(--primary-color)" : "transparent", color: seoActiveTab === tab.id ? "white" : "var(--editor-text-secondary)", border: "none", borderRadius: "5px", cursor: "pointer", transition: "all 0.2s" }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* ===== BÁSICO ===== */}
                {seoActiveTab === "basico" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>

                    {/* Title Tag */}
                    <div style={{ background: "var(--editor-bg-secondary)", padding: "14px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                      <label style={{ fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "8px" }}>Title Tag</label>
                      <input
                        type="text"
                        value={pageTitle}
                        onChange={(e) => { setPageTitle(e.target.value); setHasChanges(true); }}
                        placeholder="Ex: Home | Meu Site"
                        style={{ width: "100%", padding: "9px 11px", fontSize: "13px", border: `1.5px solid ${pageTitle.length > 60 ? "#ef4444" : pageTitle.length > 0 ? "#22c55e" : "var(--editor-bg-primary)"}`, borderRadius: "5px", outline: "none", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)" }}
                      />
                      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "5px" }}>
                        <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>Aparece na aba do navegador e nos resultados do Google.</p>
                        <span style={{ fontSize: "11px", fontWeight: "700", color: pageTitle.length > 60 ? "#ef4444" : pageTitle.length > 50 ? "#f59e0b" : "#22c55e", whiteSpace: "nowrap", marginLeft: "8px" }}>{pageTitle.length}/60</span>
                      </div>
                    </div>

                    {/* Cor de Fundo da Página */}
                    <div style={{ background: "var(--editor-bg-secondary)", padding: "14px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                      <label style={{ fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "8px" }}>Cor de Fundo da Página</label>
                      <ColorInput
                        presets={projectColors}
                        label=""
                        value={pageBgColor || "#ffffff"}
                        onChange={(v) => { setPageBgColor(v); setHasChanges(true); }}
                      />
                      <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginTop: "5px" }}>Preenche o fundo da página fora das seções (ex: nas bordas laterais em layouts do tipo "caixa").</p>
                    </div>

                    {/* Meta Descrição */}
                    <div style={{ background: "var(--editor-bg-secondary)", padding: "14px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                      <label style={{ fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "8px" }}>Meta Descrição</label>
                      <textarea
                        value={seoDescription}
                        onChange={(e) => { setSeoDescription(e.target.value.slice(0, 160)); setHasChanges(true); }}
                        placeholder="Resumo da página para o Google (120–160 caracteres)"
                        rows={3}
                        style={{ width: "100%", padding: "9px 11px", fontSize: "13px", border: `1.5px solid ${seoDescription.length > 155 ? "#f59e0b" : seoDescription.length > 0 ? "#22c55e" : "var(--editor-bg-primary)"}`, borderRadius: "5px", outline: "none", resize: "vertical", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)", fontFamily: "inherit" }}
                      />
                      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "5px" }}>
                        <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>Recomendado: 120–160 caracteres.</p>
                        <span style={{ fontSize: "11px", fontWeight: "700", color: seoDescription.length > 155 ? "#f59e0b" : seoDescription.length > 0 ? "#22c55e" : "var(--editor-text-secondary)", whiteSpace: "nowrap", marginLeft: "8px" }}>{seoDescription.length}/160</span>
                      </div>
                    </div>

                    {/* URL Slug */}
                    <div style={{ background: "var(--editor-bg-secondary)", padding: "14px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                      <label style={{ fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "8px" }}>URL Slug (Link Permanente)</label>
                      <div style={{ display: "flex", alignItems: "center", background: "var(--editor-bg-secondary)", border: "1.5px solid var(--editor-bg-primary)", borderRadius: "5px", overflow: "hidden" }}>
                        <span style={{ padding: "9px 6px 9px 11px", fontSize: "13px", color: "#94a3b8", whiteSpace: "nowrap", userSelect: "none" }}>/</span>
                        <input
                          type="text"
                          value={seoSlug}
                          onChange={(e) => {
                            const val = e.target.value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
                            setSeoSlug(val);
                            setHasChanges(true);
                          }}
                          onBlur={(e) => {
                            const val = e.target.value.replace(/-+/g, "-").replace(/^-|-$/g, "");
                            setSeoSlug(val);
                          }}
                          placeholder="minha-pagina"
                          style={{ flex: 1, padding: "9px 4px", fontSize: "13px", border: "none", outline: "none", background: "transparent", color: "var(--editor-text-main)", minWidth: 0 }}
                        />
                        <span style={{ padding: "9px 11px 9px 4px", fontSize: "13px", color: "#94a3b8", whiteSpace: "nowrap", userSelect: "none" }}>.html</span>
                      </div>
                      <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginTop: "5px" }}>Somente letras minúsculas, números e hífens. Salve para aplicar.</p>
                    </div>

                    {/* Palavras-chave */}
                    <div style={{ background: "var(--editor-bg-secondary)", padding: "14px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                      <label style={{ fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "8px" }}>Palavras-chave</label>
                      <input
                        type="text"
                        value={seoKeywords}
                        onChange={(e) => { setSeoKeywords(e.target.value); setHasChanges(true); }}
                        placeholder="palavra1, palavra2, palavra3"
                        style={{ width: "100%", padding: "9px 11px", fontSize: "13px", border: "1.5px solid var(--editor-bg-primary)", borderRadius: "5px", outline: "none", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)" }}
                      />
                      <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginTop: "5px" }}>Separe com vírgula.</p>
                    </div>
                  </div>
                )}

                {/* ===== SOCIAL ===== */}
                {seoActiveTab === "social" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>

                    {/* Preview */}
                    <div style={{ borderRadius: "5px", overflow: "hidden", border: "1px solid #e2e8f0" }}>
                      {seoOgImage ? (
                        <img src={seoOgImage} alt="Preview social" style={{ width: "100%", height: "110px", objectFit: "cover", display: "block" }} />
                      ) : (
                        <div style={{ width: "100%", height: "72px", display: "flex", alignItems: "center", justifyContent: "center", background: "#f1f5f9", flexDirection: "column", gap: "4px", color: "#94a3b8" }}>
                          <LucideImage style={{ width: 22, height: 22, opacity: 0.5 }} />
                          <span style={{ fontSize: "11px" }}>Sem imagem social</span>
                        </div>
                      )}
                      <div style={{ padding: "10px 12px", background: "white", borderTop: "1px solid #e2e8f0" }}>
                        <p style={{ fontSize: "10px", color: "#94a3b8", marginBottom: "2px", textTransform: "uppercase", letterSpacing: "0.05em" }}>seudominio.com</p>
                        <p style={{ fontSize: "13px", fontWeight: "700", color: "#1e293b", marginBottom: "2px" }}>{seoOgTitle || pageTitle || "Título da Página"}</p>
                        <p style={{ fontSize: "11px", color: "#64748b" }}>{seoOgDescription || seoDescription || "Descrição da página..."}</p>
                      </div>
                    </div>

                    {/* Imagem Social */}
                    <div style={{ background: "var(--editor-bg-secondary)", padding: "14px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                      <label style={{ fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "8px" }}>Imagem Social (og:image)</label>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <input
                          type="text"
                          value={seoOgImage}
                          onChange={(e) => { setSeoOgImage(e.target.value); setHasChanges(true); }}
                          placeholder="URL da imagem"
                          style={{ flex: 1, padding: "9px 11px", fontSize: "13px", border: "1.5px solid var(--editor-bg-primary)", borderRadius: "5px", outline: "none", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)", minWidth: 0 }}
                        />
                        <button
                          onClick={() => {
                            setMediaCallback(() => (url) => {
                              setSeoOgImage(url);
                              setHasChanges(true);
                              setShowMediaPicker(false);
                            });
                            setShowMediaPicker(true);
                          }}
                          title="Escolher da galeria"
                          style={{ padding: "9px 11px", background: "var(--editor-bg-secondary)", border: "1.5px solid var(--editor-bg-primary)", borderRadius: "5px", cursor: "pointer", color: "var(--editor-text-main)", display: "flex", alignItems: "center", flexShrink: 0 }}
                        >
                          <LucideImage style={{ width: 15, height: 15 }} />
                        </button>
                      </div>
                      <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginTop: "5px" }}>Facebook, WhatsApp, LinkedIn. Tamanho ideal: 1200×630px.</p>
                    </div>

                    {/* Social Title */}
                    <div style={{ background: "var(--editor-bg-secondary)", padding: "14px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                      <label style={{ fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "8px" }}>Título Social (og:title)</label>
                      <input
                        type="text"
                        value={seoOgTitle}
                        onChange={(e) => { setSeoOgTitle(e.target.value); setHasChanges(true); }}
                        placeholder={pageTitle || "Herda do Title Tag"}
                        style={{ width: "100%", padding: "9px 11px", fontSize: "13px", border: "1.5px solid var(--editor-bg-primary)", borderRadius: "5px", outline: "none", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)" }}
                      />
                      <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginTop: "5px" }}>Deixe em branco para herdar o Title Tag.</p>
                    </div>

                    {/* Social Description */}
                    <div style={{ background: "var(--editor-bg-secondary)", padding: "14px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                      <label style={{ fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "8px" }}>Descrição Social (og:description)</label>
                      <textarea
                        value={seoOgDescription}
                        onChange={(e) => { setSeoOgDescription(e.target.value); setHasChanges(true); }}
                        placeholder={seoDescription || "Herda da Meta Descrição"}
                        rows={3}
                        style={{ width: "100%", padding: "9px 11px", fontSize: "13px", border: "1.5px solid var(--editor-bg-primary)", borderRadius: "5px", outline: "none", resize: "vertical", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)", fontFamily: "inherit" }}
                      />
                      <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginTop: "5px" }}>Deixe em branco para herdar a Meta Descrição.</p>
                    </div>
                  </div>
                )}

                {/* ===== AVANÇADO ===== */}
                {seoActiveTab === "avancado" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>

                    {/* Indexação */}
                    <div style={{ background: "var(--editor-bg-secondary)", padding: "14px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                      <p style={{ fontSize: "11px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "12px" }}>Controle de Indexação</p>

                      {/* index/noindex */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                        <div style={{ flex: 1, paddingRight: "12px" }}>
                          <p style={{ fontSize: "13px", fontWeight: "600", color: "var(--editor-text-main)", marginBottom: "2px" }}>Indexar no Google</p>
                          <p style={{ fontSize: "11px", color: seoRobotsIndex ? "#22c55e" : "#ef4444" }}>{seoRobotsIndex ? "index — Google pode exibir esta página" : "noindex — Google não indexará esta página"}</p>
                        </div>
                        <button
                          onClick={() => { setSeoRobotsIndex(v => !v); setHasChanges(true); }}
                          style={{ width: "44px", height: "24px", borderRadius: "50px", border: "none", cursor: "pointer", background: seoRobotsIndex ? "#22c55e" : "#cbd5e1", position: "relative", transition: "background 0.2s", flexShrink: 0 }}
                        >
                          <span style={{ position: "absolute", top: "3px", left: seoRobotsIndex ? "23px" : "3px", width: "18px", height: "18px", borderRadius: "50%", background: "white", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.25)" }} />
                        </button>
                      </div>

                      {/* follow/nofollow */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ flex: 1, paddingRight: "12px" }}>
                          <p style={{ fontSize: "13px", fontWeight: "600", color: "var(--editor-text-main)", marginBottom: "2px" }}>Seguir Links</p>
                          <p style={{ fontSize: "11px", color: seoRobotsFollow ? "#22c55e" : "#f59e0b" }}>{seoRobotsFollow ? "follow — Google segue os links" : "nofollow — Google ignora os links"}</p>
                        </div>
                        <button
                          onClick={() => { setSeoRobotsFollow(v => !v); setHasChanges(true); }}
                          style={{ width: "44px", height: "24px", borderRadius: "50px", border: "none", cursor: "pointer", background: seoRobotsFollow ? "#22c55e" : "#cbd5e1", position: "relative", transition: "background 0.2s", flexShrink: 0 }}
                        >
                          <span style={{ position: "absolute", top: "3px", left: seoRobotsFollow ? "23px" : "3px", width: "18px", height: "18px", borderRadius: "50%", background: "white", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.25)" }} />
                        </button>
                      </div>

                      {!seoRobotsIndex && (
                        <div style={{ marginTop: "10px", padding: "8px 10px", background: "#fef2f2", borderRadius: "5px", border: "1px solid #fecaca", display: "flex", gap: "6px", alignItems: "flex-start" }}>
                          <AlertCircle style={{ width: 13, height: 13, color: "#ef4444", flexShrink: 0, marginTop: "1px" }} />
                          <p style={{ fontSize: "11px", color: "#b91c1c" }}>Esta página está bloqueada para o Google. Ela não aparecerá nos resultados de busca.</p>
                        </div>
                      )}
                    </div>

                    {/* Sitemap */}
                    <div style={{ background: "var(--editor-bg-secondary)", padding: "14px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ flex: 1, paddingRight: "12px" }}>
                          <p style={{ fontSize: "13px", fontWeight: "600", color: "var(--editor-text-main)", marginBottom: "2px" }}>Incluir no Sitemap</p>
                          <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)" }}>Adiciona esta página ao sitemap.xml publicado.</p>
                        </div>
                        <button
                          onClick={() => { setSeoInSitemap(v => !v); setHasChanges(true); }}
                          style={{ width: "44px", height: "24px", borderRadius: "50px", border: "none", cursor: "pointer", background: seoInSitemap ? "#22c55e" : "#cbd5e1", position: "relative", transition: "background 0.2s", flexShrink: 0 }}
                        >
                          <span style={{ position: "absolute", top: "3px", left: seoInSitemap ? "23px" : "3px", width: "18px", height: "18px", borderRadius: "50%", background: "white", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.25)" }} />
                        </button>
                      </div>
                    </div>

                    {/* URL Canônica */}
                    <div style={{ background: "var(--editor-bg-secondary)", padding: "14px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                      <label style={{ fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "8px" }}>URL Canônica</label>
                      <input
                        type="url"
                        value={seoCanonicalUrl}
                        onChange={(e) => { setSeoCanonicalUrl(e.target.value); setHasChanges(true); }}
                        placeholder="https://seudominio.com/pagina"
                        style={{ width: "100%", padding: "9px 11px", fontSize: "13px", border: "1.5px solid var(--editor-bg-primary)", borderRadius: "5px", outline: "none", background: "var(--editor-bg-secondary)", color: "var(--editor-text-main)" }}
                      />
                      <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginTop: "5px" }}>Aponta para a URL principal quando há páginas parecidas. Deixe em branco para usar a URL padrão.</p>
                    </div>

                  </div>
                )}

                {/* ===== SCRIPTS ===== */}
                {seoActiveTab === "scripts" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>

                    {/* Info banner */}
                    <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "5px", padding: "12px 14px", display: "flex", gap: "8px", alignItems: "flex-start" }}>
                      <AlertCircle style={{ width: 14, height: 14, color: "#2563eb", flexShrink: 0, marginTop: "1px" }} />
                      <p style={{ fontSize: "11px", color: "#1e40af", lineHeight: "1.5" }}>
                        Cole aqui scripts de conversão específicos desta página — eventos do Meta Pixel (Lead, Purchase), Google Ads, etc. O Pixel base (PageView) é injetado globalmente via <strong>Configurações do Projeto</strong>.
                      </p>
                    </div>

                    {/* Código no Head */}
                    <div style={{ background: "var(--editor-bg-secondary)", padding: "14px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                      <label style={{ fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "4px" }}>&lt;head&gt; — Código no Cabeçalho</label>
                      <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "8px" }}>JSON-LD (Schema Markup), meta tags extras ou scripts que devem ficar no &lt;head&gt;.</p>
                      <textarea
                        value={seoCustomCode}
                        onChange={(e) => { setSeoCustomCode(e.target.value); setHasChanges(true); }}
                        placeholder={'<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "WebPage"\n}\n</script>'}
                        rows={6}
                        spellCheck={false}
                        style={{ width: "100%", padding: "10px 12px", fontSize: "12px", border: "1.5px solid #334155", borderRadius: "5px", outline: "none", resize: "vertical", background: "#1e293b", color: "#e2e8f0", fontFamily: "monospace", lineHeight: "1.5" }}
                      />
                    </div>

                    {/* Código no Body */}
                    <div style={{ background: "var(--editor-bg-secondary)", padding: "14px", borderRadius: "5px", border: "1px solid var(--editor-border)" }}>
                      <label style={{ fontSize: "11px", fontWeight: "700", color: "var(--editor-text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "4px" }}>&lt;body&gt; — Código no Corpo</label>
                      <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginBottom: "8px" }}>Eventos de conversão do Meta Pixel (fbq track Lead/Purchase) ou outros scripts de rastreamento.</p>
                      <textarea
                        value={seoBodyCode}
                        onChange={(e) => { setSeoBodyCode(e.target.value); setHasChanges(true); }}
                        placeholder={"<script>\n  fbq('track', 'Lead');\n</script>"}
                        rows={6}
                        spellCheck={false}
                        style={{ width: "100%", padding: "10px 12px", fontSize: "12px", border: "1.5px solid #334155", borderRadius: "5px", outline: "none", resize: "vertical", background: "#1e293b", color: "#e2e8f0", fontFamily: "monospace", lineHeight: "1.5" }}
                      />
                      <p style={{ fontSize: "11px", color: "var(--editor-text-secondary)", marginTop: "6px" }}>Injetado logo após a abertura da tag &lt;body&gt;.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>

        {/* Sidebar Resizer Handle */}
        <div
          onMouseDown={() => setIsResizingSidebar(true)}
          style={{
            width: "4px",
            cursor: "col-resize",
            background: isResizingSidebar
              ? "var(--primary-color)"
              : "transparent",
            transition: "background 0.2s",
            zIndex: 100,
            marginLeft: "-2px",
            position: "relative",
          }}
          onMouseOver={(e) => {
            if (!isResizingSidebar)
              e.currentTarget.style.background = "var(--primary-color)44";
          }}
          onMouseOut={(e) => {
            if (!isResizingSidebar)
              e.currentTarget.style.background = "transparent";
          }}
        />

        {/* Preview Area */}
        <div
          style={{
            flex: 1,
            overflow: "auto",
            padding: templateType === "popup" ? "40px" : previewMode === "mobile" ? "40px 24px" : "0",
            paddingRight: isFloatingPinned ? "424px" : templateType === "popup" ? "40px" : "0",
            position: "relative",
            background: templateType === "popup" ? "rgba(15,23,42,0.88)" : previewMode === "mobile" ? "#f1f5f9" : "var(--editor-bg-primary)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: templateType === "popup" ? "center" : "flex-start",
            transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          }}
        >
          <div
            style={templateType === "popup" ? {
              width: `${popupWidth}px`,
              height: `${popupHeight}px`,
              maxWidth: "calc(100% - 40px)",
              maxHeight: "calc(100% - 40px)",
              background: hexToRgba(popupBgColor, popupBgOpacity),
              borderRadius: "5px",
              boxShadow: "0 25px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.08)",
              overflow: "hidden",
              position: "relative",
              transition: "all 0.3s ease",
              flexShrink: 0,
            } : {
              maxWidth: previewMode === "mobile" ? "375px" : "100%",
              width: "100%",
              margin: "0 auto",
              background: "white",
              borderRadius: previewMode === "mobile" ? "32px" : "0",
              boxShadow:
                previewMode === "mobile"
                  ? "0 0 0 12px var(--editor-bg-primary), 0 0 0 14px var(--editor-border), 0 32px 64px rgba(0,0,0,0.15)"
                  : "none",
              overflow: "hidden",
              minHeight: previewMode === "mobile" ? "667px" : "100%",
              height: previewMode === "mobile" ? "812px" : "100%",
              transition: "all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
              position: "relative",
              border: previewMode === "mobile" ? "2px solid #475569" : "none",
            }}
          >
            {templateType === "popup" && (
              <button
                title="Fechar popup"
                style={{
                  position: "absolute",
                  top: "10px",
                  right: "10px",
                  width: "26px",
                  height: "26px",
                  borderRadius: "50%",
                  background: "rgba(0,0,0,0.12)",
                  border: "none",
                  cursor: "default",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 100,
                  color: "#475569",
                  fontSize: "14px",
                  lineHeight: 1,
                  pointerEvents: "none",
                }}
              >
                ✕
              </button>
            )}
            {previewMode === "mobile" && (
              <div
                style={{
                  position: "absolute",
                  top: "0",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "150px",
                  height: "24px",
                  background: "var(--editor-bg-primary)",
                  borderBottomLeftRadius: "16px",
                  borderBottomRightRadius: "16px",
                  zIndex: 100,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <div
                  style={{
                    width: "40px",
                    height: "4px",
                    borderRadius: "5px",
                    background: "var(--editor-border)",
                  }}
                />
                <div
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    background: "var(--editor-border)",
                    marginLeft: "8px",
                  }}
                />
              </div>
            )}
            <div
              ref={previewContainerRef}
              style={{
                height: "100%",
                overflowY: "auto",
                overflowX: "hidden",
                paddingTop: templateType === "popup" ? "48px" : "0px",
                boxSizing: "border-box",
                backgroundColor: pageBgColor || undefined,
              }}
            >
              {sections.length === 0 ? (
                <div
                  style={{
                    padding: "80px 40px",
                    textAlign: "center",
                    color: "var(--editor-text-secondary)",
                  }}
                >
                  <Layout
                    style={{
                      width: 48,
                      height: 48,
                      margin: "0 auto 16px",
                      opacity: 0.3,
                    }}
                  />
                  <p
                    style={{
                      fontSize: "18px",
                      fontWeight: "500",
                      marginBottom: "8px",
                    }}
                  >
                    Nenhuma seção adicionada
                  </p>
                  <p style={{ fontSize: "14px" }}>
                    Clique em <strong>+ Adicionar Seção</strong> no painel
                    lateral para começar.
                  </p>
                </div>
              ) : (
                sections.map((section) => (
                  <SectionRenderer
                    key={section.id}
                    id={section.id}
                    type={section.type}
                    data={section.data}
                    style={section.style}
                    isSelected={section.id === selectedSectionId}
                    selectedElementKey={section.type === 'header_group' || section.type === 'footer_group' ? null : (section.id === selectedSectionId ? selectedElement?.key : null)}
                    readOnly={section.type === 'header_group' || section.type === 'footer_group'}
                    onClick={(e) => {
                      setSelectedSectionId(section.id);
                      if (!USE_FLOATING_EDITOR)
                        setActiveSidebarTab("sections_edit");

                      if (section.type === 'header_group' || section.type === 'footer_group') {
                        setSelectedElement(null);
                        return;
                      }

                      // Detect which element was clicked via data-type attribute
                      const target = e.target.closest('[data-type]');
                      if (target) {
                        // Prevent link navigation in editor mode
                        const link = e.target.closest('a[href]');
                        if (link) e.preventDefault();

                        // card-item and gallery-item containers take priority over their inner elements
                        const containerTarget =
                          e.target.closest('[data-type="card-item"]') ||
                          e.target.closest('[data-type="gallery-item"]');
                        const effectiveTarget = containerTarget || target;

                        const dataType = effectiveTarget.getAttribute('data-type');
                        const el = getElementFromDataType(dataType, section);
                        setSelectedElement(el || null);
                      } else {
                        setSelectedElement(null);
                      }
                    }}
                    onContextMenu={(e) => {
                      if (section.type === 'header_group' || section.type === 'footer_group') return;
                      const target = e.target.closest('[data-type]');
                      const dataType = target?.getAttribute('data-type');
                      // Copiar/colar propriedades só existe para Mini Título/Título/Descrição por enquanto —
                      // clicar com o botão direito em qualquer outro ponto da seção abre o menu da seção
                      // (Salvar como Seção Global / Clonar / Excluir) em vez do menu de propriedades.
                      const isPropsElement = dataType && ['title', 'mini-title', 'description'].includes(dataType);
                      if (!isPropsElement) {
                        e.preventDefault();
                        setSelectedSectionId(section.id);
                        setSelectedElement(null);
                        setSectionContextMenu({ x: e.clientX, y: e.clientY, sectionId: section.id });
                        return;
                      }
                      const el = getElementFromDataType(dataType, section);
                      if (!el) return;
                      e.preventDefault();
                      setSelectedSectionId(section.id);
                      setSelectedElement(el);
                      setElementContextMenu({ x: e.clientX, y: e.clientY, sectionId: section.id, el });
                    }}
                    context={{
                      projectId: projectId,
                      posts: allPosts,
                      menus: menus,
                      templates: allTemplates,
                      forms: forms,
                      previewMode: previewMode,
                      primaryFont: primaryFont,
                      secondaryFont: secondaryFont,
                      selectedBancos: selectedBancos,
                      mediaMetadata: mediaMetadata,
                      privacyPolicyContent: projectLegalContent.privacyPolicyContent,
                      termsOfUseContent: projectLegalContent.termsOfUseContent,
                      legalLinkColor: projectLegalContent.legalLinkColor,
                    }}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {elementContextMenu &&
        createPortal(
          (() => {
            const canPaste =
              copiedElementProps &&
              copiedElementProps.label === elementContextMenu.el.label;
            const menuWidth = 220;
            const menuHeight = 92;
            const left = Math.min(elementContextMenu.x, window.innerWidth - menuWidth - 12);
            const top = Math.min(elementContextMenu.y, window.innerHeight - menuHeight - 12);
            const menuItemStyle = (disabled) => ({
              display: "flex",
              alignItems: "center",
              gap: "10px",
              width: "100%",
              padding: "10px 14px",
              fontSize: "13px",
              fontWeight: "600",
              color: disabled ? "var(--editor-text-secondary)" : "var(--editor-text-main)",
              background: "transparent",
              border: "none",
              textAlign: "left",
              cursor: disabled ? "default" : "pointer",
              opacity: disabled ? 0.5 : 1,
            });
            return (
              <div
                data-element-context-menu
                style={{
                  position: "fixed",
                  top,
                  left,
                  zIndex: 100000,
                  background: "var(--editor-bg-primary)",
                  border: "1px solid var(--editor-border)",
                  borderRadius: "8px",
                  boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
                  minWidth: "220px",
                  padding: "6px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    padding: "6px 10px",
                    fontSize: "10px",
                    fontWeight: "800",
                    letterSpacing: "0.5px",
                    color: "var(--editor-text-secondary)",
                  }}
                >
                  {elementContextMenu.el.label?.toUpperCase()}
                </div>
                <button
                  style={menuItemStyle(false)}
                  onClick={() => {
                    const section = sections.find((s) => s.id === elementContextMenu.sectionId);
                    if (section) copyElementProperties(section, elementContextMenu.el);
                    setElementContextMenu(null);
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.background = "var(--editor-bg-secondary)")}
                  onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <LucideIcons.Copy size={14} /> Copiar propriedades
                </button>
                <button
                  disabled={!canPaste}
                  style={menuItemStyle(!canPaste)}
                  title={
                    canPaste
                      ? undefined
                      : `Copie as propriedades de um(a) "${elementContextMenu.el.label}" primeiro`
                  }
                  onClick={() => {
                    if (!canPaste) return;
                    pasteElementProperties(elementContextMenu.sectionId, elementContextMenu.el);
                    setElementContextMenu(null);
                  }}
                  onMouseOver={(e) => canPaste && (e.currentTarget.style.background = "var(--editor-bg-secondary)")}
                  onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <LucideIcons.ClipboardPaste size={14} /> Colar propriedades
                </button>
              </div>
            );
          })(),
          document.body,
        )}

      {/* Section context menu: Salvar como Seção Global / Clonar / Excluir — mesmas
          ações que viviam na aba Avançado, agora padronizadas aqui. */}
      {sectionContextMenu &&
        createPortal(
          (() => {
            const menuWidth = 240;
            const menuHeight = 140;
            const left = Math.min(sectionContextMenu.x, window.innerWidth - menuWidth - 12);
            const top = Math.min(sectionContextMenu.y, window.innerHeight - menuHeight - 12);
            const menuItemStyle = (danger) => ({
              display: "flex",
              alignItems: "center",
              gap: "10px",
              width: "100%",
              padding: "10px 14px",
              fontSize: "13px",
              fontWeight: "600",
              color: danger ? "#ef4444" : "var(--editor-text-main)",
              background: "transparent",
              border: "none",
              textAlign: "left",
              cursor: "pointer",
            });
            const section = sections.find((s) => s.id === sectionContextMenu.sectionId);
            return (
              <div
                data-section-context-menu
                style={{
                  position: "fixed",
                  top,
                  left,
                  zIndex: 100000,
                  background: "var(--editor-bg-primary)",
                  border: "1px solid var(--editor-border)",
                  borderRadius: "8px",
                  boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
                  minWidth: `${menuWidth}px`,
                  padding: "6px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    padding: "6px 10px",
                    fontSize: "10px",
                    fontWeight: "800",
                    letterSpacing: "0.5px",
                    color: "var(--editor-text-secondary)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {(section?.customName || section?.data?.title || SECTION_TEMPLATES[section?.type]?.label || "SEÇÃO").toUpperCase()}
                </div>
                <button
                  style={menuItemStyle(false)}
                  onClick={() => {
                    openSaveGlobalSectionModal(sectionContextMenu.sectionId);
                    setSectionContextMenu(null);
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.background = "var(--editor-bg-secondary)")}
                  onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <LucideIcons.Bookmark size={14} /> Salvar como Seção Global
                </button>
                <button
                  style={menuItemStyle(false)}
                  onClick={() => {
                    cloneSection(sectionContextMenu.sectionId);
                    setSectionContextMenu(null);
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.background = "var(--editor-bg-secondary)")}
                  onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <Layers size={14} /> Clonar
                </button>
                <div style={{ height: "1px", background: "var(--editor-border)", margin: "4px 0" }} />
                <button
                  style={menuItemStyle(true)}
                  onClick={() => {
                    requestDeleteSection(sectionContextMenu.sectionId);
                    setSectionContextMenu(null);
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.background = "rgba(239, 68, 68, 0.1)")}
                  onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <Trash2 size={14} /> Excluir
                </button>
              </div>
            );
          })(),
          document.body,
        )}

      {/* Floating Property Editor (Bubble Style) */}
      {USE_FLOATING_EDITOR && selectedSectionId && (
        <div
          style={{
            position: "fixed",
            left: isFloatingPinned ? "auto" : floatingEditorPos.x,
            right: isFloatingPinned ? 0 : "auto",
            top: isFloatingPinned ? "64px" : floatingEditorPos.y,
            bottom: isFloatingPinned ? 0 : "auto",
            width: isFloatingPinned ? "400px" : `${floatingEditorWidth}px`,
            background: "var(--editor-bg-primary)",
            borderRadius: isFloatingPinned ? "0" : "10px",
            boxShadow: isFloatingPinned ? "-4px 0 30px rgba(0,0,0,0.2)" : "0 20px 50px rgba(0,0,0,0.5)",
            zIndex: 1000,
            display: "flex",
            flexDirection: "column",
            maxHeight: isFloatingPinned ? "calc(100vh - 64px)" : "85vh",
            border: isFloatingPinned ? "none" : "1px solid var(--editor-border)",
            borderLeft: isFloatingPinned ? "1px solid var(--editor-border)" : "1px solid var(--editor-border)",
            pointerEvents: "auto",
            transition: (isDraggingFloating || isResizingFloating) ? "none" : "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
            overflow: isFloatingPinned ? "visible" : "hidden",
          }}
        >
          {/* Header / Drag Handle */}
          <div
            onMouseDown={handleFloatingDragStart}
            style={{
              padding: "14px 18px",
              borderBottom: "1px solid var(--editor-border)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              cursor: isDraggingFloating ? "grabbing" : "grab",
              background: "var(--editor-bg-secondary)",
              userSelect: "none",
              borderTopLeftRadius: isFloatingPinned ? "0" : "10px",
              borderTopRightRadius: isFloatingPinned ? "0" : "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  background: "var(--editor-bg-secondary)",
                  padding: "6px",
                  borderRadius: "5px",
                  border: "1px solid var(--editor-border)",
                }}
              >
                {(() => {
                  if (selectedElement) {
                    if (selectedElement.type === "text")
                      return <Type size={16} color="var(--primary-color)" />;
                    if (selectedElement.type === "button")
                      return (
                        <MousePointer2 size={16} color="var(--primary-color)" />
                      );
                    if (selectedElement.type === "media")
                      return (
                        <ImageIcon size={16} color="var(--primary-color)" />
                      );
                    if (selectedElement.type === "list")
                      return <Layout size={16} color="var(--primary-color)" />;
                    return <Settings size={16} color="var(--primary-color)" />;
                  }
                  if (selectedSection) {
                    const IconComp =
                      LucideIcons[
                        SECTION_TEMPLATES[selectedSection.type]?.icon
                      ] || LucideIcons.Square;
                    return <IconComp size={16} color="var(--primary-color)" />;
                  }
                  return <Settings size={16} color="var(--primary-color)" />;
                })()}
              </div>
              <div>
                <div
                  style={{
                    fontWeight: "700",
                    fontSize: "13px",
                    color: "var(--editor-text-main)",
                  }}
                >
                  Propriedades -{" "}
                  {selectedElement
                    ? selectedElement.key === "images" && selectedSection
                      ? `Imagens (${selectedSection.data.images?.length || 0})`
                      : selectedElement.key === "posts" && selectedSection
                        ? "Artigos"
                        : selectedElement.label
                    : selectedSection
                      ? SECTION_TEMPLATES[selectedSection.type]?.label
                      : ""}
                </div>
                <div style={{ fontSize: "11px", color: "#64748b" }}>
                  {selectedElement
                    ? selectedSection
                      ? SECTION_TEMPLATES[selectedSection.type]?.label
                      : ""
                    : "Configurações da Seção"}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                onClick={() => setIsFloatingPinned(!isFloatingPinned)}
                style={{
                  border: "none",
                  background: isFloatingPinned ? "var(--primary-color)" : "var(--editor-border)",
                  width: "28px",
                  height: "28px",
                  borderRadius: "50%",
                  cursor: "pointer",
                  color: isFloatingPinned ? "white" : "var(--editor-text-secondary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.2s",
                }}
                title={isFloatingPinned ? "Soltar Janela" : "Fixar Janela"}
              >
                <LucideIcons.Pin size={14} style={{ transform: isFloatingPinned ? "rotate(45deg)" : "none", transition: "transform 0.2s" }} />
              </button>
              <button
                onClick={() => { setSelectedSectionId(null); setIsFloatingPinned(false); }}
                style={{
                  border: "none",
                  background: "var(--editor-border)",
                  width: "28px",
                  height: "28px",
                  borderRadius: "50%",
                  cursor: "pointer",
                  color: "var(--editor-text-secondary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.2s",
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.background = "#ef4444";
                  e.currentTarget.style.color = "#fff";
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = "var(--editor-border)";
                  e.currentTarget.style.color = "var(--editor-text-secondary)";
                }}
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Content */}
          <div style={{ flex: 1, overflow: "auto", paddingBottom: "20px" }}>
            {renderEditPanel()}
          </div>

          {/* Footer / Drag Hint */}
          <div
            style={{
              padding: "8px",
              textAlign: "center",
              background: "var(--editor-bg-secondary)",
              borderTop: "1px solid var(--editor-border)",
              borderBottomLeftRadius: isFloatingPinned ? "0" : "10px",
              borderBottomRightRadius: isFloatingPinned ? "0" : "10px",
            }}
          >
            <div
              style={{
                width: "40px",
                height: "4px",
                borderRadius: "5px",
                background: "var(--editor-border)",
                margin: "0 auto",
              }}
            />
          </div>

          {/* Resize handle — right edge, only when floating */}
          {!isFloatingPinned && (
            <div
              onMouseDown={handleFloatingResizeStart}
              title="Arrastar para redimensionar"
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                width: "6px",
                height: "100%",
                cursor: "ew-resize",
                zIndex: 10,
                borderTopRightRadius: "10px",
                borderBottomRightRadius: "10px",
                background: isResizingFloating ? "var(--primary-color)" : "transparent",
                transition: "background 0.15s",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(99,102,241,0.3)"; }}
              onMouseLeave={(e) => { if (!isResizingFloating) e.currentTarget.style.background = "transparent"; }}
            />
          )}
        </div>
      )}

      {/* Media Picker Modal */}
      {showMediaPicker && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 2000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            background: "rgba(15, 23, 42, 0.8)",
            backdropFilter: "blur(4px)",
          }}
        >
          <div
            style={{
              background: "var(--editor-bg-primary)",
              borderRadius: "5px",
              boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
              width: "100%",
              maxWidth: "900px",
              maxHeight: "85vh",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              border: "1px solid var(--editor-border)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "16px 20px",
                borderBottom: "1px solid var(--editor-border)",
                background: "var(--editor-bg-secondary)",
              }}
            >
              <h3
                style={{
                  fontSize: "16px",
                  fontWeight: "700",
                  color: "var(--editor-text-main)",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <ImageIcon
                  style={{ width: 18, height: 18, color: "#8b5cf6" }}
                />
                Escolher Imagem
              </h3>
              <button
                onClick={() => {
                  setShowMediaPicker(false);
                  setMediaCallback(null);
                }}
                style={{
                  color: "var(--editor-text-secondary)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <X style={{ width: 20, height: 20 }} />
              </button>
            </div>
            <div style={{ flex: 1, overflow: "auto", padding: "16px" }}>
              <MediaGallery
                projectId={projectId}
                onSelect={(url) => {
                  if (mediaCallback) mediaCallback(url);
                }}
                selectMode={true}
                mediaMetadata={mediaMetadata}
                onMetadataChange={setMediaMetadata}
              />
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(15, 23, 42, 0.8)",
            backdropFilter: "blur(4px)",
          }}
        >
          <div
            style={{
              background: "var(--editor-bg-primary)",
              borderRadius: "5px",
              padding: "32px",
              maxWidth: "420px",
              width: "100%",
              textAlign: "center",
              boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
              border: "1px solid var(--editor-border)",
            }}
          >
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "rgba(251, 191, 36, 0.1)",
                margin: "0 auto 16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid rgba(251, 191, 36, 0.2)",
              }}
            >
              <AlertCircle
                style={{ width: 24, height: 24, color: "#fbbf24" }}
              />
            </div>
            <h3
              style={{
                fontSize: "18px",
                fontWeight: "700",
                color: "var(--editor-text-main)",
                marginBottom: "8px",
              }}
            >
              Alterações não salvas!
            </h3>
            <p
              style={{
                fontSize: "14px",
                color: "var(--editor-text-secondary)",
                marginBottom: "24px",
                lineHeight: "1.5",
              }}
            >
              Você possui edições que ainda não foram salvas. Se sair agora,
              essas alterações serão perdidas permanentemente.
            </p>
            <div
              style={{ display: "flex", gap: "12px", justifyContent: "center" }}
            >
              <button
                onClick={() => setShowExitConfirm(false)}
                style={{
                  padding: "10px 24px",
                  fontSize: "14px",
                  fontWeight: "500",
                  background: "var(--editor-border)",
                  color: "var(--editor-text-main)",
                  border: "none",
                  borderRadius: "5px",
                  cursor: "pointer",
                  flex: 1,
                }}
              >
                Continuar Editando
              </button>
              <button
                onClick={() => navigate(`/project/${projectId}`)}
                style={{
                  padding: "10px 24px",
                  fontSize: "14px",
                  fontWeight: "600",
                  background: "#ef4444",
                  color: "white",
                  border: "none",
                  borderRadius: "5px",
                  cursor: "pointer",
                  flex: 1,
                }}
              >
                Sair sem Salvar
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Card Edit Modal logic removed as it's now inline */}

      {deleteConfirmId && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(15, 23, 42, 0.8)",
            backdropFilter: "blur(4px)",
          }}
        >
          <div
            style={{
              background: "var(--editor-bg-primary)",
              borderRadius: "5px",
              padding: "32px",
              maxWidth: "420px",
              width: "100%",
              textAlign: "center",
              boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
              border: "1px solid var(--editor-border)",
            }}
          >
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "rgba(239, 68, 68, 0.1)",
                margin: "0 auto 16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid rgba(239, 68, 68, 0.2)",
              }}
            >
              <Trash2 style={{ width: 24, height: 24, color: "#ef4444" }} />
            </div>
            <h3
              style={{
                fontSize: "18px",
                fontWeight: "700",
                color: "var(--editor-text-main)",
                marginBottom: "8px",
              }}
            >
              Excluir seção?
            </h3>
            <p
              style={{
                fontSize: "14px",
                color: "var(--editor-text-secondary)",
                marginBottom: "24px",
                lineHeight: "1.5",
              }}
            >
              Todo o conteúdo desta seção será perdido permanentemente.
            </p>
            <div
              style={{ display: "flex", gap: "12px", justifyContent: "center" }}
            >
              <button
                onClick={() => setDeleteConfirmId(null)}
                style={{
                  padding: "10px 24px",
                  fontSize: "14px",
                  fontWeight: "500",
                  background: "var(--editor-border)",
                  color: "var(--editor-text-main)",
                  border: "none",
                  borderRadius: "5px",
                  cursor: "pointer",
                  flex: 1,
                }}
              >
                Cancelar
              </button>
              <button
                onClick={confirmDeleteSection}
                style={{
                  padding: "10px 24px",
                  fontSize: "14px",
                  fontWeight: "600",
                  background: "#ef4444",
                  color: "white",
                  border: "none",
                  borderRadius: "5px",
                  cursor: "pointer",
                  flex: 1,
                }}
              >
                Sim, Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {saveGlobalSectionModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(15, 23, 42, 0.8)",
            backdropFilter: "blur(4px)",
          }}
        >
          <div
            style={{
              background: "var(--editor-bg-primary)",
              borderRadius: "5px",
              padding: "32px",
              maxWidth: "420px",
              width: "100%",
              textAlign: "center",
              boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
              border: "1px solid var(--editor-border)",
            }}
          >
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "rgba(var(--primary-color-rgb), 0.1)",
                margin: "0 auto 16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid rgba(var(--primary-color-rgb), 0.2)",
              }}
            >
              <LucideIcons.Bookmark style={{ width: 24, height: 24, color: "var(--primary-color)" }} />
            </div>
            <h3
              style={{
                fontSize: "18px",
                fontWeight: "700",
                color: "var(--editor-text-main)",
                marginBottom: "8px",
              }}
            >
              Salvar como Seção Global
            </h3>
            <p
              style={{
                fontSize: "14px",
                color: "var(--editor-text-secondary)",
                marginBottom: "16px",
                lineHeight: "1.5",
              }}
            >
              Fica disponível para adicionar em qualquer página deste projeto.
            </p>
            <input
              autoFocus
              value={saveGlobalSectionModal.name}
              onChange={(e) => setSaveGlobalSectionModal((prev) => ({ ...prev, name: e.target.value }))}
              onKeyDown={(e) => e.key === "Enter" && confirmSaveGlobalSection()}
              placeholder="Nome da Seção Global"
              style={{
                width: "100%",
                padding: "10px 12px",
                fontSize: "13px",
                border: "1px solid var(--editor-border)",
                borderRadius: "5px",
                outline: "none",
                background: "var(--editor-bg-secondary)",
                color: "var(--editor-text-main)",
                marginBottom: "24px",
                boxSizing: "border-box",
                textAlign: "left",
              }}
            />
            <div
              style={{ display: "flex", gap: "12px", justifyContent: "center" }}
            >
              <button
                onClick={() => setSaveGlobalSectionModal(null)}
                style={{
                  padding: "10px 24px",
                  fontSize: "14px",
                  fontWeight: "500",
                  background: "var(--editor-border)",
                  color: "var(--editor-text-main)",
                  border: "none",
                  borderRadius: "5px",
                  cursor: "pointer",
                  flex: 1,
                }}
              >
                Cancelar
              </button>
              <button
                onClick={confirmSaveGlobalSection}
                disabled={savingGlobalSection || !saveGlobalSectionModal.name.trim()}
                style={{
                  padding: "10px 24px",
                  fontSize: "14px",
                  fontWeight: "600",
                  background: "var(--primary-color)",
                  color: "white",
                  border: "none",
                  borderRadius: "5px",
                  cursor: "pointer",
                  flex: 1,
                  opacity: savingGlobalSection || !saveGlobalSectionModal.name.trim() ? 0.6 : 1,
                }}
              >
                {savingGlobalSection ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showNoProductsWarning && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(15, 23, 42, 0.8)",
            backdropFilter: "blur(4px)",
          }}
        >
          <div
            style={{
              background: "var(--editor-bg-primary)",
              borderRadius: "5px",
              padding: "32px",
              maxWidth: "420px",
              width: "100%",
              textAlign: "center",
              boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
              border: "1px solid var(--editor-border)",
            }}
          >
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "rgba(37, 99, 235, 0.1)",
                margin: "0 auto 16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid rgba(37, 99, 235, 0.2)",
              }}
            >
              <AlertCircle style={{ width: 24, height: 24, color: "#2563eb" }} />
            </div>
            <h3
              style={{
                fontSize: "18px",
                fontWeight: "700",
                color: "var(--editor-text-main)",
                marginBottom: "8px",
              }}
            >
              Cadastre um produto antes
            </h3>
            <p
              style={{
                fontSize: "14px",
                color: "var(--editor-text-secondary)",
                marginBottom: "24px",
                lineHeight: "1.5",
              }}
            >
              A seção "Listar Produtos" precisa de pelo menos um produto cadastrado na loja para ser adicionada. Cadastre um produto no painel da loja e tente novamente.
            </p>
            <button
              onClick={() => setShowNoProductsWarning(false)}
              style={{
                padding: "10px 24px",
                fontSize: "14px",
                fontWeight: "600",
                background: "var(--primary-color)",
                color: "white",
                border: "none",
                borderRadius: "5px",
                cursor: "pointer",
                width: "100%",
              }}
            >
              Entendi
            </button>
          </div>
        </div>
      )}

      {itemToDelete && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(15, 23, 42, 0.8)",
            backdropFilter: "blur(4px)",
          }}
        >
          <div
            style={{
              background: "var(--editor-bg-primary)",
              borderRadius: "5px",
              padding: "32px",
              maxWidth: "420px",
              width: "100%",
              textAlign: "center",
              boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
              border: "1px solid var(--editor-border)",
            }}
          >
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "rgba(239, 68, 68, 0.1)",
                margin: "0 auto 16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid rgba(239, 68, 68, 0.2)",
              }}
            >
              <Trash2 style={{ width: 24, height: 24, color: "#ef4444" }} />
            </div>
            <h3
              style={{
                fontSize: "18px",
                fontWeight: "700",
                color: "var(--editor-text-main)",
                marginBottom: "8px",
              }}
            >
              Excluir item?
            </h3>
            <p
              style={{
                fontSize: "14px",
                color: "var(--editor-text-secondary)",
                marginBottom: "24px",
                lineHeight: "1.5",
              }}
            >
              As informações deste item serão removidas permanentemente.
            </p>
            <div
              style={{ display: "flex", gap: "12px", justifyContent: "center" }}
            >
              <button
                onClick={() => setItemToDelete(null)}
                style={{
                  padding: "10px 24px",
                  fontSize: "14px",
                  fontWeight: "500",
                  background: "var(--editor-border)",
                  color: "var(--editor-text-main)",
                  border: "none",
                  borderRadius: "5px",
                  cursor: "pointer",
                  flex: 1,
                }}
              >
                Cancelar
              </button>
              <button
                onClick={confirmDeleteItem}
                style={{
                  padding: "10px 24px",
                  fontSize: "14px",
                  fontWeight: "600",
                  background: "#ef4444",
                  color: "white",
                  border: "none",
                  borderRadius: "5px",
                  cursor: "pointer",
                  flex: 1,
                }}
              >
                Sim, Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Icon Picker Modal */}
      <IconPickerModal
        isOpen={showIconPicker}
        onClose={() => setShowIconPicker(false)}
        onSelect={(iconName) => {
          if (iconPickingTarget) {
            if (iconPickingTarget.footerSocialIndex !== undefined) {
              updateFooterSocial(
                iconPickingTarget.sectionId,
                iconPickingTarget.footerColIndex,
                iconPickingTarget.footerSocialIndex,
                "icon",
                iconName,
              );
              setEditingFooterSocial((prev) => prev ? { ...prev, icon: iconName } : prev);
            } else if (iconPickingTarget.footerColIndex !== undefined) {
              updateFooterLinkItem(
                iconPickingTarget.sectionId,
                iconPickingTarget.footerColIndex,
                iconPickingTarget.footerItemIndex,
                "icon",
                iconName,
              );
            } else if (iconPickingTarget.itemIndex !== undefined) {
              updateTopBarItem(
                iconPickingTarget.sectionId,
                iconPickingTarget.itemIndex,
                "icon",
                iconName,
              );
            } else if (
              iconPickingTarget.cardIndex === -1 &&
              iconPickingTarget.dataKey
            ) {
              // Global style icon (e.g. FAQ arrow, Cesta da loja)
              updateSectionStyle(
                iconPickingTarget.sectionId,
                iconPickingTarget.dataKey,
                iconName,
              );
            } else {
              const dataKey = iconPickingTarget.dataKey || "cards";
              updateCard(
                iconPickingTarget.sectionId,
                iconPickingTarget.cardIndex,
                "icon",
                iconName,
                dataKey,
              );

              // Also update local editing state if applicable
              if (
                editingCard &&
                editingCard.index === iconPickingTarget.cardIndex
              ) {
                setEditingCard((prev) => ({ ...prev, icon: iconName }));
              }
            }
          }
          setShowIconPicker(false);
        }}
      />

      <style>{`
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                
                :root {
                    --editor-bg-primary: ${isDark ? "#1e293b" : "#f8fafc"};
                    --editor-bg-secondary: ${isDark ? "#0f172a" : "#ffffff"};
                    --editor-bg-deep: ${isDark ? "#0b1120" : "#f1f5f9"};
                    --editor-border: ${isDark ? "#334155" : "#e2e8f0"};
                    --editor-text-main: ${isDark ? "#f8fafc" : "#1e293b"};
                    --editor-text-secondary: ${isDark ? "#94a3b8" : "#64748b"};
                    --editor-item-hover: ${isDark ? "#334155" : "#f1f5f9"};
                }

                /* Custom Scrollbar */
                *::-webkit-scrollbar {
                    width: 5px;
                    height: 5px;
                }
                *::-webkit-scrollbar-track {
                    background: transparent;
                }
                *::-webkit-scrollbar-thumb {
                    background: var(--editor-border);
                    border-radius: 8px;
                }
                *::-webkit-scrollbar-thumb:hover {
                    background: var(--primary-color);
                }
                
                /* Selection text */
                ::selection {
                    background: rgba(var(--primary-color-rgb), 0.4);
                    color: white;
                }
            `}</style>

      <PublishOverlay visible={isPublishing} progress={publishProgress} label={publishLabel} />

      {/* Floating Notification Toast */}
      {notification && (
        <div
          style={{
            position: "fixed",
            top: "24px",
            right: "24px",
            zIndex: 99999,
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "16px 24px",
            background: "var(--editor-bg-secondary)",
            borderRadius: "5px",
            border: `1px solid ${notification.type === "success" ? "#22c55e" : "#ef4444"}`,
            boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
            color: "var(--editor-text-main)",
            animation: "toastSlideIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
            backdropFilter: "blur(10px)",
          }}
        >
          {notification.type === "success" ? (
            <div
              style={{
                background: "#22c55e15",
                padding: "8px",
                borderRadius: "50%",
                color: "#22c55e",
              }}
            >
              <CheckCircle size={20} />
            </div>
          ) : (
            <div
              style={{
                background: "#ef444415",
                padding: "8px",
                borderRadius: "50%",
                color: "#ef4444",
              }}
            >
              <AlertCircle size={20} />
            </div>
          )}
          <span style={{ fontSize: "14px", fontWeight: "600" }}>
            {notification.message}
          </span>
          <button
            onClick={() => setNotification(null)}
            style={{
              marginLeft: "12px",
              color: "var(--editor-text-secondary)",
              cursor: "pointer",
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <style>{`
                @keyframes toastSlideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `}</style>
    </div>
  );
};

export default SectionBuilder;
