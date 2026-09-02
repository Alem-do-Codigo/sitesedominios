import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  ArrowRight, ShoppingBag, FileText,
  ChevronDown, Star, Upload, Eye, Layers, MousePointer,
  Menu, X, CheckCircle,
} from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

/* ─── CSS (blobs + gradient text + glow buttons) ───────────────────────────── */
const CSS = `
  @keyframes blobA {
    0%,100%{ border-radius:60% 40% 30% 70%/60% 30% 70% 40%; transform:translate(0,0) scale(1); }
    33%    { border-radius:30% 60% 70% 40%/50% 60% 30% 60%; transform:translate(30px,-50px) scale(1.05); }
    66%    { border-radius:50% 60% 30% 60%/40% 30% 70% 50%; transform:translate(-20px,20px) scale(0.95); }
  }
  @keyframes blobB {
    0%,100%{ border-radius:40% 60% 70% 30%/40% 50% 60% 50%; transform:translate(0,0) scale(1); }
    33%    { border-radius:70% 30% 40% 60%/60% 40% 50% 50%; transform:translate(-30px,50px) scale(0.95); }
    66%    { border-radius:50% 40% 60% 40%/50% 70% 30% 40%; transform:translate(20px,-30px) scale(1.05); }
  }
  @keyframes gradientMove {
    0%,100%{ background-position:0% 50%; }
    50%    { background-position:100% 50%; }
  }
  .mkx-blob-a { animation:blobA 10s ease-in-out infinite; }
  .mkx-blob-b { animation:blobB 13s ease-in-out infinite; }
  .mkx-gradient-text {
    display:inline-block;
    background:linear-gradient(90deg,#60a5fa,#a78bfa,#f472b6,#60a5fa);
    background-size:300% auto;
    -webkit-background-clip:text; -webkit-text-fill-color:transparent;
    background-clip:text;
    animation:gradientMove 4s linear infinite;
  }
  .mkx-grid-bg {
    background-image:
      linear-gradient(rgba(99,102,241,.055) 1px,transparent 1px),
      linear-gradient(90deg,rgba(99,102,241,.055) 1px,transparent 1px);
    background-size:44px 44px;
  }
  .mkx-glow {
    box-shadow:0 0 22px rgba(99,102,241,.5),0 0 55px rgba(99,102,241,.22);
    transition:box-shadow .3s,transform .2s;
  }
  .mkx-glow:hover { box-shadow:0 0 32px rgba(99,102,241,.75),0 0 80px rgba(99,102,241,.35); transform:translateY(-2px); }
  .mkx-link { transition:color .15s; text-decoration:none; }
  .mkx-link:hover { color:#6366f1 !important; }
  .mkx-chevron { transition:transform .25s ease; }
  .mkx-chevron.open { transform:rotate(180deg); }
`;

/* ─── Cursor glow ───────────────────────────────────────────────────────────── */
function CursorGlow() {
  const ref = useRef(null);
  useEffect(() => {
    if ('ontouchstart' in window) return;
    const el = ref.current;
    el.style.display = 'block';
    const fn = (e) => gsap.to(el, { x: e.clientX, y: e.clientY, duration: 1, ease: 'power3.out' });
    window.addEventListener('mousemove', fn);
    return () => window.removeEventListener('mousemove', fn);
  }, []);
  return (
    <div ref={ref} style={{
      display: 'none', position: 'fixed', top: 0, left: 0,
      width: 380, height: 380, borderRadius: '50%',
      background: 'radial-gradient(circle,rgba(99,102,241,.11) 0%,transparent 70%)',
      filter: 'blur(16px)', pointerEvents: 'none', zIndex: 0,
      transform: 'translate(-50%,-50%)', mixBlendMode: 'screen',
    }} />
  );
}

/* ─── Particle canvas ───────────────────────────────────────────────────────── */
function ParticleCanvas() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId, pts = [];

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    const init = () => {
      pts = Array.from({ length: 65 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - .5) * .22,
        vy: (Math.random() - .5) * .22,
        r: Math.random() * 1.4 + .5,
        o: Math.random() * .3 + .08,
      }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 115) {
            ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[j].x, pts[j].y);
            ctx.strokeStyle = `rgba(129,140,248,${.13 * (1 - d / 115)})`;
            ctx.lineWidth = .6; ctx.stroke();
          }
        }
      }
      pts.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = canvas.width; else if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height; else if (p.y > canvas.height) p.y = 0;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(129,140,248,${p.o})`; ctx.fill();
      });
      rafId = requestAnimationFrame(draw);
    };
    resize(); init(); draw();
    const onResize = () => { resize(); init(); };
    window.addEventListener('resize', onResize);
    return () => { cancelAnimationFrame(rafId); window.removeEventListener('resize', onResize); };
  }, []);
  return <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />;
}

/* ─── Logo ──────────────────────────────────────────────────────────────────── */
function BlokixLogo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <rect x="2"  y="2"  width="12" height="12" rx="3" fill="#6366F1" />
      <rect x="18" y="2"  width="12" height="12" rx="3" fill="#818CF8" />
      <rect x="2"  y="18" width="12" height="12" rx="3" fill="#818CF8" />
      <rect x="18" y="18" width="12" height="12" rx="3" fill="#6366F1" />
    </svg>
  );
}

/* ─── Editor mockup ─────────────────────────────────────────────────────────── */
function EditorMockup() {
  return (
    <div className="w-full rounded-2xl overflow-hidden shadow-2xl" style={{ border: '1px solid rgba(99,102,241,.25)', background: '#0D1117' }}>
      <div style={{ height: 40, background: '#161B22', borderBottom: '1px solid rgba(99,102,241,.15)', display: 'flex', alignItems: 'center', padding: '0 16px', gap: 8 }}>
        <div style={{ display: 'flex', gap: 5 }}>
          {['#FF5F57','#FEBC2E','#28C840'].map(c => <div key={c} style={{ width: 11, height: 11, borderRadius: '50%', background: c, opacity: .85 }} />)}
        </div>
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
          <div style={{ background: 'rgba(99,102,241,.12)', borderRadius: 6, padding: '3px 16px', fontSize: 11, color: 'rgba(148,163,184,.7)', border: '1px solid rgba(99,102,241,.15)' }}>blokix.com.br/editor</div>
        </div>
      </div>
      <div style={{ display: 'flex', height: 290 }}>
        <div style={{ width: 148, background: '#0D1117', borderRight: '1px solid rgba(99,102,241,.12)', padding: 10, display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
          <p style={{ color: 'rgba(148,163,184,.5)', fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', padding: '0 4px', marginBottom: 2 }}>Blocos</p>
          {['Hero','Sobre','Serviços','Galeria','Preços','Depoimentos','Contato'].map(b => (
            <div key={b} style={{ background: 'rgba(99,102,241,.07)', border: '1px solid rgba(99,102,241,.15)', borderRadius: 6, padding: '5px 8px', fontSize: 10, color: 'rgba(148,163,184,.8)' }}>{b}</div>
          ))}
        </div>
        <div style={{ flex: 1, background: '#080C14', padding: 12, display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden' }}>
          <div style={{ background: 'linear-gradient(135deg,rgba(99,102,241,.35),rgba(139,92,246,.25))', borderRadius: 10, padding: 16, border: '2px solid rgba(99,102,241,.3)' }}>
            <div style={{ height: 8, background: 'rgba(255,255,255,.3)', borderRadius: 4, width: '70%', marginBottom: 6 }} />
            <div style={{ height: 6, background: 'rgba(255,255,255,.18)', borderRadius: 4, width: '50%', marginBottom: 12 }} />
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ height: 24, background: '#6366F1', borderRadius: 6, padding: '0 12px', display: 'flex', alignItems: 'center' }}>
                <div style={{ height: 6, width: 40, background: 'rgba(255,255,255,.8)', borderRadius: 3 }} />
              </div>
              <div style={{ height: 24, background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.2)', borderRadius: 6, padding: '0 10px', display: 'flex', alignItems: 'center' }}>
                <div style={{ height: 6, width: 30, background: 'rgba(255,255,255,.4)', borderRadius: 3 }} />
              </div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
            {['#6366F1','#8B5CF6','#06B6D4'].map((c,i) => (
              <div key={i} style={{ background: 'rgba(30,40,60,.8)', borderRadius: 8, padding: 10, border: '1px solid rgba(99,102,241,.15)' }}>
                <div style={{ width: 20, height: 20, borderRadius: 5, background: c+'30', border:`1px solid ${c}50`, marginBottom: 8 }} />
                <div style={{ height: 5, background: 'rgba(148,163,184,.3)', borderRadius: 3, width: '80%', marginBottom: 4 }} />
                <div style={{ height: 4, background: 'rgba(148,163,184,.2)', borderRadius: 3, marginBottom: 2 }} />
                <div style={{ height: 4, background: 'rgba(148,163,184,.15)', borderRadius: 3, width: '65%' }} />
              </div>
            ))}
          </div>
          <div style={{ background: 'rgba(30,40,60,.6)', borderRadius: 8, padding: 10, border: '1px solid rgba(99,102,241,.1)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(99,102,241,.2)', flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ height: 6, background: 'rgba(148,163,184,.35)', borderRadius: 3, width: '55%', marginBottom: 5 }} />
              <div style={{ height: 4, background: 'rgba(148,163,184,.2)', borderRadius: 3, width: '90%' }} />
            </div>
          </div>
        </div>
        <div style={{ width: 140, background: '#0D1117', borderLeft: '1px solid rgba(99,102,241,.12)', padding: 10, display: 'flex', flexDirection: 'column', gap: 10, flexShrink: 0 }}>
          <p style={{ color: 'rgba(148,163,184,.5)', fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', padding: '0 4px' }}>Propriedades</p>
          {['Texto','Cor de Fundo','Espaçamento','Bordas','Sombras'].map(p => (
            <div key={p} style={{ fontSize: 9 }}>
              <p style={{ color: 'rgba(148,163,184,.6)', marginBottom: 3 }}>{p}</p>
              <div style={{ height: 20, background: 'rgba(99,102,241,.08)', borderRadius: 5, border: '1px solid rgba(99,102,241,.15)' }} />
            </div>
          ))}
          <div style={{ marginTop: 'auto' }}>
            <div style={{ background: '#6366F1', borderRadius: 7, padding: '8px 0', textAlign: 'center', fontSize: 10, color: 'white', fontWeight: 700 }}>Publicar</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Framer Motion variants ────────────────────────────────────────────────── */
const ease = [0.22, 1, 0.36, 1];
const fadeUp    = { hidden: { opacity: 0, y: 40 },          show: { opacity: 1, y: 0,  transition: { duration: .65, ease } } };
const fadeLeft  = { hidden: { opacity: 0, x: -50 },         show: { opacity: 1, x: 0,  transition: { duration: .65, ease } } };
const fadeRight = { hidden: { opacity: 0, x: 50 },          show: { opacity: 1, x: 0,  transition: { duration: .65, ease } } };
const scaleIn   = { hidden: { opacity: 0, scale: .88 },     show: { opacity: 1, scale: 1, transition: { duration: .55, ease } } };
const stagger   = { hidden: {},                              show: { transition: { staggerChildren: .1 } } };
const staggerFast = { hidden: {},                            show: { transition: { staggerChildren: .07 } } };

/* ─── Static data ───────────────────────────────────────────────────────────── */
const FEATURES = [
  { icon: MousePointer, bg:'#EEF2FF', fg:'#6366F1', title:'Editor Visual Drag & Drop',    desc:'Monte seu site arrastando e soltando blocos prontos. Intuitivo para qualquer pessoa, sem nenhum código.' },
  { icon: FileText,     bg:'#FFF7ED', fg:'#F97316', title:'Formulários Inteligentes',      desc:'Crie formulários personalizados, capture leads e gerencie todos os contatos direto no painel.' },
  { icon: ShoppingBag,  bg:'#FDF4FF', fg:'#A855F7', title:'Loja Virtual Completa',         desc:'Módulo e-commerce nativo com catálogo, carrinho de compras e gestão de pedidos.' },
  { icon: Upload,       bg:'#ECFEFF', fg:'#06B6D4', title:'Publicação com 1 Clique',       desc:'Conecte suas credenciais de FTP e publique direto no servidor sem sair da plataforma.' },
  { icon: Layers,       bg:'#FFF1F2', fg:'#F43F5E', title:'Templates Profissionais',       desc:'Dezenas de layouts prontos por segmento: restaurante, clínica, loja, agência e muito mais.' },
  { icon: Eye,          bg:'#F0FDF4', fg:'#22C55E', title:'Preview em Tempo Real',         desc:'Visualize seu site em mobile, tablet e desktop antes de publicar, com fidelidade total.' },
];

const STEPS = [
  { n:'01', title:'Escolha seu template',  desc:'Selecione entre dezenas de layouts prontos para o seu nicho. Clínicas, lojas, restaurantes, agências — há um template perfeito para você.', from:'#3B82F6', to:'#6366F1' },
  { n:'02', title:'Personalize tudo',      desc:'Edite textos, troque cores, adicione imagens e mova blocos livremente. O que você vê é exatamente o que será publicado.', from:'#6366F1', to:'#8B5CF6' },
  { n:'03', title:'Publique e converta',   desc:'Conecte seu domínio e publique com um clique via FTP. Comece a receber clientes e vendas online imediatamente.', from:'#8B5CF6', to:'#D946EF' },
];

const TESTIMONIALS = [
  { name:'Fernanda Alves',  role:'Proprietária · Chic Modas',        text:'Criei minha loja completa em menos de 3 horas e já estou vendendo. É muito mais simples e poderoso do que qualquer outra plataforma.', rating:5 },
  { name:'Ricardo Santos',  role:'Diretor · RS Marketing Digital',    text:'Gerencio 30 sites de clientes com o plano Agência. Economizo dias de desenvolvimento por mês e entrego projetos mais rápido.', rating:5 },
  { name:'Paula Mendes',    role:'Nutricionista · Clínica Nutrivida', text:'Nunca imaginei criar um site tão profissional sem saber programar. Meu consultório recebe agendamentos online todos os dias.', rating:5 },
];

const FAQS = [
  { q:'Preciso saber programar para usar o Blokix?',        a:'Não! O Blokix foi criado para quem não tem conhecimento técnico. Basta arrastar, soltar e personalizar blocos para montar o site.' },
  { q:'Posso usar meu próprio domínio?',                     a:'Sim! Você pode conectar qualquer domínio ao seu site. Oferecemos suporte completo na configuração de DNS e hospedagem.' },
  { q:'Como funciona o período de teste gratuito?',          a:'Você tem 7 dias para explorar todos os recursos sem pagar nada e sem informar cartão de crédito. Ao final, escolha o plano para continuar.' },
  { q:'Os sites são responsivos (funcionam no celular)?',    a:'Sim! Todos os sites são automaticamente responsivos. Você também pode personalizar o layout de mobile e tablet separadamente.' },
  { q:'Como funciona a publicação do site?',                 a:'Insira as credenciais de FTP da sua hospedagem no painel e clique em "Publicar". O sistema envia os arquivos direto para o servidor.' },
  { q:'Posso criar uma loja virtual?',                       a:'Sim! O módulo de e-commerce está disponível com catálogo, carrinho de compras e gestão de pedidos.' },
  { q:'Posso cancelar quando quiser?',                       a:'Sim! Sem fidelidade. Cancele quando quiser direto pelo painel, sem burocracia e sem taxas extras.' },
];

const HERO_TYPES = ['sem escrever código', 'em poucos minutos', 'com drag & drop', 'sem complicação'];
const NAV_LINKS  = [['#recursos','Recursos'],['#como-funciona','Como Funciona'],['#faq','FAQ']];

/* ─── Counter hook (rAF-based, easeOutQuart) ────────────────────────────────── */
function useCounter(target, duration = 2000) {
  const [val, setVal] = useState(0);
  const ref   = useRef(null);
  const fired = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !fired.current) {
        fired.current = true;
        const start = performance.now();
        const ease  = t => 1 - Math.pow(1 - t, 4);
        const tick  = (now) => {
          const p = Math.min((now - start) / duration, 1);
          setVal(Math.round(ease(p) * target));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: .5 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [target, duration]);
  return [val, ref];
}

/* ─── Main component ────────────────────────────────────────────────────────── */
export default function Marketing() {
  const [scrolled,  setScrolled]  = useState(false);
  const [menuOpen,  setMenuOpen]  = useState(false);
  const [openFaq,   setOpenFaq]   = useState(null);
  const [typeIdx,   setTypeIdx]   = useState(0);

  const { scrollY } = useScroll();
  const blob1Y = useTransform(scrollY, [0, 600], [0, -90]);
  const blob2Y = useTransform(scrollY, [0, 600], [0,  70]);
  const blob3Y = useTransform(scrollY, [0, 600], [0, -40]);

  const [s1, r1] = useCounter(800);
  const [s2, r2] = useCounter(15);
  const [s3, r3] = useCounter(98);
  const [s4, r4] = useCounter(60);

  /* Lenis smooth scroll */
  useEffect(() => {
    const lenis = new Lenis({ duration: 1.2 });
    let rafId;
    const raf = (time) => { lenis.raf(time); rafId = requestAnimationFrame(raf); };
    rafId = requestAnimationFrame(raf);
    return () => { cancelAnimationFrame(rafId); lenis.destroy(); };
  }, []);

  /* Navbar scroll state */
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  /* Cycling hero text */
  useEffect(() => {
    const t = setInterval(() => setTypeIdx(i => (i + 1) % HERO_TYPES.length), 3200);
    return () => clearInterval(t);
  }, []);

  useEffect(() => { if (menuOpen && scrolled) setMenuOpen(false); }, [scrolled]);

  return (
    <div style={{ fontFamily:"'Inter',sans-serif", color:'#0F172A', background:'#fff', overflowX:'hidden' }}>
      <style>{CSS}</style>
      <CursorGlow />

      {/* ── NAVBAR ──────────────────────────────────────────────────────────── */}
      <motion.nav
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: .7, ease }}
        style={{
          position:'fixed', top:0, left:0, right:0, zIndex:100, height:68,
          transition:'background .3s,box-shadow .3s,border-color .3s',
          background: scrolled ? 'rgba(255,255,255,.93)' : 'transparent',
          backdropFilter: scrolled ? 'blur(16px)' : 'none',
          borderBottom: scrolled ? '1px solid rgba(148,163,184,.2)' : '1px solid transparent',
          boxShadow: scrolled ? '0 1px 24px rgba(0,0,0,.07)' : 'none',
        }}>
        <div style={{ maxWidth:1200, margin:'0 auto', padding:'0 24px', height:'100%', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <a href="#" style={{ display:'flex', alignItems:'center', gap:10, textDecoration:'none' }}>
            <BlokixLogo size={28} />
            <span style={{ fontFamily:"'Montserrat',sans-serif", fontWeight:800, fontSize:20, color: scrolled ? '#0F172A':'#fff', transition:'color .3s', letterSpacing:'-0.02em' }}>Blokix</span>
          </a>
          <div className="hidden md:flex" style={{ display:'flex', alignItems:'center', gap:32 }}>
            {NAV_LINKS.map(([href,label]) => (
              <a key={href} href={href} className="mkx-link" style={{ fontSize:14, fontWeight:500, color: scrolled ? '#475569':'rgba(255,255,255,.82)' }}>{label}</a>
            ))}
          </div>
          <div className="hidden md:flex" style={{ display:'flex', alignItems:'center', gap:12 }}>
            <a href="/login" className="mkx-link" style={{ fontSize:14, fontWeight:500, color: scrolled ? '#475569':'rgba(255,255,255,.82)', padding:'8px 14px', borderRadius:8 }}>Entrar</a>
            <motion.a href="/login" className="mkx-glow"
              whileHover={{ scale:1.04 }} whileTap={{ scale:.97 }}
              style={{ background:'#6366F1', color:'#fff', fontSize:14, fontWeight:700, padding:'9px 20px', borderRadius:10, textDecoration:'none', display:'flex', alignItems:'center', gap:6 }}>
              Criar site grátis <ArrowRight size={14} />
            </motion.a>
          </div>
          <button onClick={() => setMenuOpen(v => !v)} className="block md:hidden" style={{ background:'none', border:'none', cursor:'pointer', color: scrolled ? '#334155':'#fff', padding:6 }}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity:0, y:-12 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-12 }}
              transition={{ duration:.25, ease }}
              style={{ background:'#fff', borderTop:'1px solid #F1F5F9', padding:'16px 24px', display:'flex', flexDirection:'column', gap:12, boxShadow:'0 8px 24px rgba(0,0,0,.1)' }}>
              {NAV_LINKS.map(([href,label]) => (
                <a key={href} href={href} onClick={() => setMenuOpen(false)} className="mkx-link" style={{ color:'#334155', fontWeight:500, padding:'4px 0', fontSize:15 }}>{label}</a>
              ))}
              <hr style={{ border:'none', borderTop:'1px solid #F1F5F9' }} />
              <a href="/login" className="mkx-link" style={{ color:'#334155', fontWeight:500, padding:'4px 0', fontSize:15 }}>Entrar</a>
              <a href="/login" style={{ background:'#6366F1', color:'#fff', textAlign:'center', padding:'12px 0', borderRadius:10, fontWeight:700, textDecoration:'none', fontSize:15 }}>Criar site grátis</a>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>

      {/* ── HERO ────────────────────────────────────────────────────────────── */}
      <section style={{ minHeight:'100vh', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', position:'relative', overflow:'hidden', padding:'100px 24px 80px', background:'linear-gradient(135deg,#050A14 0%,#0F172A 55%,#0D0A24 100%)' }}>
        <div className="mkx-grid-bg" style={{ position:'absolute', inset:0, opacity:.7 }} />
        <ParticleCanvas />

        {/* Parallax blobs */}
        <motion.div style={{ y: blob1Y, position:'absolute', width:520, height:520, background:'radial-gradient(circle,rgba(99,102,241,.5),rgba(139,92,246,.2))', filter:'blur(70px)', top:'-10%', left:'-6%', opacity:.22 }} className="mkx-blob-a" />
        <motion.div style={{ y: blob2Y, position:'absolute', width:640, height:640, background:'radial-gradient(circle,rgba(59,130,246,.4),rgba(99,102,241,.2))', filter:'blur(90px)', bottom:'-18%', right:'-8%', opacity:.18 }} className="mkx-blob-b" />
        <motion.div style={{ y: blob3Y, position:'absolute', width:320, height:320, background:'radial-gradient(circle,rgba(244,114,182,.4),rgba(168,85,247,.15))', filter:'blur(60px)', top:'28%', right:'8%', opacity:.15 }} className="mkx-blob-a" />

        <div style={{ position:'relative', zIndex:1, maxWidth:900, width:'100%', textAlign:'center' }}>
          {/* Badge */}
          <motion.div
            initial={{ opacity:0, scale:.85 }} animate={{ opacity:1, scale:1 }}
            transition={{ duration:.6, ease, delay:.1 }}
            style={{ display:'inline-flex', alignItems:'center', gap:8, background:'rgba(99,102,241,.12)', border:'1px solid rgba(99,102,241,.3)', color:'#A5B4FC', fontSize:13, fontWeight:600, padding:'6px 16px', borderRadius:99, marginBottom:32 }}>
            <motion.span animate={{ rotate:[0,15,0,-15,0] }} transition={{ duration:1.5, repeat:Infinity, repeatDelay:3 }}>✨</motion.span>
            O construtor de sites mais completo do Brasil
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity:0, y:35 }} animate={{ opacity:1, y:0 }}
            transition={{ duration:.75, ease, delay:.2 }}
            style={{ fontFamily:"'Montserrat',sans-serif", fontWeight:900, fontSize:'clamp(2.4rem,6vw,4.5rem)', lineHeight:1.08, color:'#fff', margin:'0 0 0', letterSpacing:'-0.025em' }}>
            Crie sites<br />
            <AnimatePresence mode="wait">
              <motion.span key={typeIdx} className="mkx-gradient-text"
                initial={{ opacity:0, y:22, filter:'blur(8px)' }}
                animate={{ opacity:1, y:0,  filter:'blur(0px)' }}
                exit={{ opacity:0, y:-22, filter:'blur(8px)' }}
                transition={{ duration:.45, ease }}>
                {HERO_TYPES[typeIdx]}
              </motion.span>
            </AnimatePresence>
          </motion.h1>

          {/* Subheadline */}
          <motion.p
            initial={{ opacity:0, y:28 }} animate={{ opacity:1, y:0 }}
            transition={{ duration:.7, ease, delay:.4 }}
            style={{ fontSize:'clamp(1rem,2.5vw,1.2rem)', color:'rgba(148,163,184,.9)', maxWidth:580, margin:'24px auto 40px', lineHeight:1.7 }}>
            Monte landing pages, lojas virtuais e sites institucionais com arrastar e soltar.
            Publique com um clique e alcance mais clientes online.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }}
            transition={{ duration:.65, ease, delay:.55 }}
            style={{ display:'flex', flexWrap:'wrap', justifyContent:'center', gap:14, marginBottom:16 }}>
            <motion.a href="/login" className="mkx-glow"
              whileHover={{ scale:1.05 }} whileTap={{ scale:.97 }}
              style={{ background:'#6366F1', color:'#fff', fontWeight:700, fontSize:17, padding:'14px 32px', borderRadius:14, textDecoration:'none', display:'inline-flex', alignItems:'center', gap:8 }}>
              Criar meu site grátis <ArrowRight size={18} />
            </motion.a>
            <motion.a href="#como-funciona"
              whileHover={{ borderColor:'rgba(99,102,241,.5)', background:'rgba(99,102,241,.12)', color:'#fff' }}
              style={{ color:'rgba(203,213,225,.85)', fontWeight:600, fontSize:16, padding:'14px 26px', borderRadius:14, border:'1px solid rgba(99,102,241,.25)', background:'rgba(99,102,241,.06)', textDecoration:'none', display:'inline-flex', alignItems:'center', gap:8, transition:'all .2s' }}>
              <Eye size={16} /> Ver como funciona
            </motion.a>
          </motion.div>

          <motion.p
            initial={{ opacity:0 }} animate={{ opacity:1 }}
            transition={{ delay:.75, duration:.6 }}
            style={{ color:'rgba(100,116,139,.8)', fontSize:13 }}>
            7 dias grátis &nbsp;·&nbsp; Sem cartão de crédito &nbsp;·&nbsp; Cancele quando quiser
          </motion.p>

          {/* Mockup */}
          <motion.div
            initial={{ opacity:0, y:60, scale:.96 }} animate={{ opacity:1, y:0, scale:1 }}
            transition={{ duration:.9, ease, delay:.7 }}
            style={{ marginTop:60 }}
            whileHover={{ y:-6, transition:{ duration:.4, ease } }}>
            <EditorMockup />
          </motion.div>
        </div>
      </section>

      {/* ── STATS ───────────────────────────────────────────────────────────── */}
      <section style={{ background:'#0F172A', padding:'56px 24px', borderTop:'1px solid rgba(99,102,241,.12)', borderBottom:'1px solid rgba(99,102,241,.12)' }}>
        <motion.div
          initial="hidden" whileInView="show" viewport={{ once:true, margin:'-40px' }}
          variants={stagger}
          style={{ maxWidth:900, margin:'0 auto', display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:32, textAlign:'center' }}>
          {[
            { ref:r1, display: `+${s1}`,    label:'Sites criados' },
            { ref:r2, display: `+${s2}k`,   label:'Páginas publicadas' },
            { ref:r3, display: `${s3}%`,    label:'Satisfação dos clientes' },
            { ref:r4, display: `+${s4}`,    label:'Blocos disponíveis' },
          ].map(({ ref, display, label }) => (
            <motion.div key={label} variants={fadeUp}>
              <p ref={ref} style={{ fontFamily:"'Montserrat',sans-serif", fontSize:'clamp(2rem,5vw,3rem)', fontWeight:900, color:'#fff', margin:'0 0 4px', letterSpacing:'-0.02em' }}>{display}</p>
              <p style={{ color:'rgba(148,163,184,.7)', fontSize:14 }}>{label}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ── FEATURES ────────────────────────────────────────────────────────── */}
      <section id="recursos" style={{ padding:'100px 24px', background:'#fff' }}>
        <div style={{ maxWidth:1160, margin:'0 auto' }}>
          <motion.div initial="hidden" whileInView="show" viewport={{ once:true, margin:'-60px' }} variants={fadeUp} style={{ textAlign:'center', marginBottom:64 }}>
            <p style={{ color:'#6366F1', fontWeight:700, fontSize:12, textTransform:'uppercase', letterSpacing:'0.15em', marginBottom:12 }}>Recursos</p>
            <h2 style={{ fontFamily:"'Montserrat',sans-serif", fontWeight:900, fontSize:'clamp(1.8rem,4vw,2.8rem)', color:'#0F172A', margin:'0 0 16px', letterSpacing:'-0.02em' }}>Tudo que você precisa para decolar</h2>
            <p style={{ color:'#64748B', fontSize:18, maxWidth:560, margin:'0 auto' }}>Plataforma completa pensada para performance, facilidade e conversão.</p>
          </motion.div>
          <motion.div initial="hidden" whileInView="show" viewport={{ once:true, margin:'-40px' }} variants={stagger}
            style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))', gap:24 }}>
            {FEATURES.map(({ icon:Icon, bg, fg, title, desc }) => (
              <motion.div key={title} variants={fadeUp}
                whileHover={{ y:-5, boxShadow:'0 20px 40px -12px rgba(99,102,241,.15)', borderColor:'rgba(99,102,241,.35)' }}
                style={{ padding:32, borderRadius:20, border:'2px solid #F1F5F9', background:'#fff', cursor:'default', transition:'box-shadow .25s,border-color .25s' }}>
                <motion.div whileHover={{ scale:1.12, rotate:3 }} transition={{ type:'spring', stiffness:300 }}
                  style={{ width:52, height:52, borderRadius:14, background:bg, display:'flex', alignItems:'center', justifyContent:'center', marginBottom:20 }}>
                  <Icon size={24} color={fg} />
                </motion.div>
                <h3 style={{ fontWeight:700, fontSize:19, color:'#0F172A', margin:'0 0 10px' }}>{title}</h3>
                <p style={{ color:'#64748B', lineHeight:1.65, margin:0, fontSize:15 }}>{desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── HOW IT WORKS ────────────────────────────────────────────────────── */}
      <section id="como-funciona" style={{ padding:'100px 24px', background:'#F8FAFF' }}>
        <div style={{ maxWidth:1000, margin:'0 auto' }}>
          <motion.div initial="hidden" whileInView="show" viewport={{ once:true, margin:'-60px' }} variants={fadeUp} style={{ textAlign:'center', marginBottom:72 }}>
            <p style={{ color:'#6366F1', fontWeight:700, fontSize:12, textTransform:'uppercase', letterSpacing:'0.15em', marginBottom:12 }}>Como funciona</p>
            <h2 style={{ fontFamily:"'Montserrat',sans-serif", fontWeight:900, fontSize:'clamp(1.8rem,4vw,2.8rem)', color:'#0F172A', margin:'0 0 16px', letterSpacing:'-0.02em' }}>Do zero ao ar em minutos</h2>
            <p style={{ color:'#64748B', fontSize:18, maxWidth:480, margin:'0 auto' }}>Três passos simples para ter seu site profissional no ar.</p>
          </motion.div>
          <div style={{ display:'flex', flexDirection:'column', gap:80 }}>
            {STEPS.map(({ n, title, desc, from, to }, i) => (
              <div key={n} style={{ display:'flex', flexDirection: i%2===0 ? 'row':'row-reverse', alignItems:'center', gap:60, flexWrap:'wrap' }}>
                <motion.div initial="hidden" whileInView="show" viewport={{ once:true, margin:'-40px' }} variants={i%2===0 ? fadeLeft : fadeRight} style={{ flex:'1 1 280px' }}>
                  <motion.div whileHover={{ scale:1.05, rotate:2 }} transition={{ type:'spring', stiffness:250 }}
                    style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', width:60, height:60, borderRadius:16, background:`linear-gradient(135deg,${from},${to})`, fontFamily:"'Montserrat',sans-serif", fontWeight:900, fontSize:22, color:'#fff', marginBottom:20 }}>{n}</motion.div>
                  <h3 style={{ fontFamily:"'Montserrat',sans-serif", fontWeight:800, fontSize:24, color:'#0F172A', margin:'0 0 14px' }}>{title}</h3>
                  <p style={{ color:'#64748B', fontSize:17, lineHeight:1.7, margin:0 }}>{desc}</p>
                </motion.div>
                <motion.div initial="hidden" whileInView="show" viewport={{ once:true, margin:'-40px' }} variants={i%2===0 ? fadeRight : fadeLeft} style={{ flex:'1 1 300px' }}
                  whileHover={{ y:-6, transition:{ duration:.3 } }}>
                  <div style={{ borderRadius:20, padding:3, background:`linear-gradient(135deg,${from},${to})` }}>
                    <div style={{ background:'#fff', borderRadius:18, height:220, display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <div style={{ textAlign:'center' }}>
                        <div style={{ width:64, height:64, borderRadius:18, background:`linear-gradient(135deg,${from},${to})`, margin:'0 auto 16px', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:"'Montserrat',sans-serif", fontWeight:900, fontSize:26, color:'#fff' }}>{n}</div>
                        <p style={{ color:'#94A3B8', fontSize:14 }}>{title}</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ────────────────────────────────────────────────────── */}
      <section style={{ padding:'100px 24px', background:'#fff' }}>
        <div style={{ maxWidth:1060, margin:'0 auto' }}>
          <motion.div initial="hidden" whileInView="show" viewport={{ once:true, margin:'-60px' }} variants={fadeUp} style={{ textAlign:'center', marginBottom:64 }}>
            <p style={{ color:'#6366F1', fontWeight:700, fontSize:12, textTransform:'uppercase', letterSpacing:'0.15em', marginBottom:12 }}>Depoimentos</p>
            <h2 style={{ fontFamily:"'Montserrat',sans-serif", fontWeight:900, fontSize:'clamp(1.8rem,4vw,2.8rem)', color:'#0F172A', margin:'0 0 14px', letterSpacing:'-0.02em' }}>Quem usa, aprova</h2>
            <p style={{ color:'#64748B', fontSize:17 }}>Veja o que nossos clientes dizem sobre o Blokix.</p>
          </motion.div>
          <motion.div initial="hidden" whileInView="show" viewport={{ once:true, margin:'-40px' }} variants={stagger}
            style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:24 }}>
            {TESTIMONIALS.map(({ name, role, text, rating }) => (
              <motion.div key={name} variants={scaleIn}
                whileHover={{ y:-5, boxShadow:'0 16px 36px -8px rgba(99,102,241,.14)', borderColor:'rgba(99,102,241,.25)' }}
                style={{ background:'#fff', borderRadius:20, padding:32, border:'2px solid #F1F5F9', transition:'box-shadow .25s,border-color .25s' }}>
                <div style={{ display:'flex', gap:3, marginBottom:18 }}>
                  {[...Array(rating)].map((_,i) => (
                    <motion.span key={i} initial={{ opacity:0, scale:0 }} whileInView={{ opacity:1, scale:1 }} viewport={{ once:true }} transition={{ delay: i*.07, type:'spring', stiffness:300 }}>
                      <Star size={16} color="#FBBF24" fill="#FBBF24" />
                    </motion.span>
                  ))}
                </div>
                <p style={{ color:'#475569', lineHeight:1.7, fontSize:15, fontStyle:'italic', margin:'0 0 24px' }}>"{text}"</p>
                <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                  <div style={{ width:42, height:42, borderRadius:'50%', background:'linear-gradient(135deg,#6366F1,#8B5CF6)', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:800, fontSize:18, flexShrink:0 }}>{name[0]}</div>
                  <div>
                    <p style={{ fontWeight:700, color:'#0F172A', fontSize:14, margin:0 }}>{name}</p>
                    <p style={{ color:'#94A3B8', fontSize:12, margin:0 }}>{role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── FAQ ─────────────────────────────────────────────────────────────── */}
      <section id="faq" style={{ padding:'100px 24px', background:'#F8FAFF' }}>
        <div style={{ maxWidth:720, margin:'0 auto' }}>
          <motion.div initial="hidden" whileInView="show" viewport={{ once:true, margin:'-60px' }} variants={fadeUp} style={{ textAlign:'center', marginBottom:64 }}>
            <p style={{ color:'#6366F1', fontWeight:700, fontSize:12, textTransform:'uppercase', letterSpacing:'0.15em', marginBottom:12 }}>FAQ</p>
            <h2 style={{ fontFamily:"'Montserrat',sans-serif", fontWeight:900, fontSize:'clamp(1.8rem,4vw,2.8rem)', color:'#0F172A', margin:'0 0 14px', letterSpacing:'-0.02em' }}>Dúvidas frequentes</h2>
            <p style={{ color:'#64748B', fontSize:17 }}>Tudo que você precisa saber antes de começar.</p>
          </motion.div>
          <motion.div initial="hidden" whileInView="show" viewport={{ once:true, margin:'-40px' }} variants={staggerFast} style={{ display:'flex', flexDirection:'column', gap:12 }}>
            {FAQS.map(({ q, a }, i) => (
              <motion.div key={i} variants={fadeUp}
                style={{ border:`2px solid ${openFaq===i ? '#C7D2FE':'#F1F5F9'}`, borderRadius:16, overflow:'hidden', transition:'border-color .2s', background:'#fff' }}>
                <button onClick={() => setOpenFaq(openFaq===i ? null : i)}
                  style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'20px 24px', background:'transparent', border:'none', cursor:'pointer', textAlign:'left', gap:16 }}>
                  <span style={{ fontWeight:600, fontSize:16, color:'#0F172A' }}>{q}</span>
                  <motion.span animate={{ rotate: openFaq===i ? 180 : 0 }} transition={{ duration:.25, ease }}>
                    <ChevronDown size={18} color="#94A3B8" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {openFaq===i && (
                    <motion.div
                      initial={{ height:0, opacity:0 }} animate={{ height:'auto', opacity:1 }} exit={{ height:0, opacity:0 }}
                      transition={{ duration:.3, ease:[.22,1,.36,1] }}
                      style={{ overflow:'hidden' }}>
                      <div style={{ padding:'0 24px 20px', color:'#64748B', lineHeight:1.7, fontSize:15 }}>{a}</div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── FINAL CTA ───────────────────────────────────────────────────────── */}
      <section style={{ position:'relative', overflow:'hidden', padding:'100px 24px', background:'linear-gradient(135deg,#050A14 0%,#1E1040 100%)' }}>
        <div className="mkx-grid-bg" style={{ position:'absolute', inset:0, opacity:.4 }} />
        <div style={{ position:'absolute', width:500, height:500, borderRadius:'50%', background:'radial-gradient(circle,rgba(99,102,241,.35),transparent)', filter:'blur(80px)', top:'-30%', left:'50%', transform:'translateX(-50%)' }} />
        <motion.div initial="hidden" whileInView="show" viewport={{ once:true, margin:'-60px' }} variants={fadeUp}
          style={{ position:'relative', zIndex:1, maxWidth:680, margin:'0 auto', textAlign:'center' }}>
          <h2 style={{ fontFamily:"'Montserrat',sans-serif", fontWeight:900, fontSize:'clamp(2rem,5vw,3.2rem)', color:'#fff', margin:'0 0 20px', letterSpacing:'-0.025em' }}>Pronto para criar seu site?</h2>
          <p style={{ color:'rgba(148,163,184,.85)', fontSize:18, lineHeight:1.7, margin:'0 0 40px' }}>
            Junte-se a centenas de empreendedores que já usam o Blokix para ter presença profissional online e converter mais clientes.
          </p>
          <motion.a href="/login" className="mkx-glow"
            whileHover={{ scale:1.05 }} whileTap={{ scale:.97 }}
            style={{ display:'inline-flex', alignItems:'center', gap:10, background:'#6366F1', color:'#fff', fontWeight:800, fontSize:18, padding:'16px 40px', borderRadius:16, textDecoration:'none' }}>
            Criar meu site grátis <ArrowRight size={20} />
          </motion.a>
          <p style={{ color:'rgba(100,116,139,.7)', fontSize:13, marginTop:18 }}>7 dias grátis · Sem cartão de crédito · Cancele quando quiser</p>
        </motion.div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────────────────────── */}
      <footer style={{ background:'#020617', borderTop:'1px solid rgba(99,102,241,.12)', padding:'64px 24px 40px' }}>
        <div style={{ maxWidth:1160, margin:'0 auto' }}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:48, marginBottom:48 }}>
            <div style={{ gridColumn:'span 2' }}>
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
                <BlokixLogo size={26} />
                <span style={{ fontFamily:"'Montserrat',sans-serif", fontWeight:800, fontSize:19, color:'#fff', letterSpacing:'-0.02em' }}>Blokix</span>
              </div>
              <p style={{ color:'rgba(148,163,184,.65)', fontSize:14, lineHeight:1.7, maxWidth:300 }}>O construtor de sites mais simples e poderoso do Brasil. Crie, publique e venda online.</p>
            </div>
            <div>
              <p style={{ color:'#fff', fontWeight:600, fontSize:14, marginBottom:20 }}>Produto</p>
              <ul style={{ listStyle:'none', padding:0, margin:0, display:'flex', flexDirection:'column', gap:12 }}>
                {NAV_LINKS.map(([href,label]) => (
                  <li key={href}><a href={href} className="mkx-link" style={{ color:'rgba(148,163,184,.65)', fontSize:14 }}>{label}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <p style={{ color:'#fff', fontWeight:600, fontSize:14, marginBottom:20 }}>Conta</p>
              <ul style={{ listStyle:'none', padding:0, margin:0, display:'flex', flexDirection:'column', gap:12 }}>
                {[['Fazer login','/login'],['Criar conta grátis','/login'],['Esqueci minha senha','/login']].map(([label,href]) => (
                  <li key={label}><a href={href} className="mkx-link" style={{ color:'rgba(148,163,184,.65)', fontSize:14 }}>{label}</a></li>
                ))}
              </ul>
            </div>
          </div>
          <div style={{ borderTop:'1px solid rgba(99,102,241,.1)', paddingTop:28, display:'flex', flexWrap:'wrap', justifyContent:'space-between', alignItems:'center', gap:16 }}>
            <p style={{ color:'rgba(100,116,139,.6)', fontSize:13 }}>© {new Date().getFullYear()} Blokix. Todos os direitos reservados.</p>
            <div style={{ display:'flex', gap:24 }}>
              {['Termos de Uso','Política de Privacidade','Cookies'].map(item => (
                <a key={item} href="#" className="mkx-link" style={{ color:'rgba(100,116,139,.6)', fontSize:13 }}>{item}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
