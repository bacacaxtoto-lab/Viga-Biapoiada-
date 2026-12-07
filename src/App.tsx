import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

type IconName = 'beam' | 'grid' | 'book' | 'arrow' | 'download' | 'reset' | 'check' | 'info' | 'chevron' | 'layers';
function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, ReactNode> = {
    beam: <><path d="M4 5h16M4 19h16M9 5v14M15 5v14" /></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    book: <><path d="M12 5v15M3 4c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2Z" /></>,
    arrow: <><path d="M5 12h14m-5-5 5 5-5 5" /></>,
    download: <><path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5" /></>,
    reset: <><path d="M4 10a8 8 0 1 1 1 8M4 4v6h6" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6m0-11v1" /></>,
    chevron: <path d="m9 5 7 7-7 7" />,
    layers: <><path d="m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5" /></>,
  };
  return <svg className={`h-5 w-5 shrink-0 ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
const initial = { length: 6, load: 15, position: 2, elasticity: 200, inertia: 833 };
type Parameters = typeof initial;
type LoadType = 'point' | 'distributed';
const fmt = (n: number, digits = 2) => n.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
function calculate(p: Parameters, type: LoadType) {
  const { length: L, load: P, position: a } = p;
  const b = L - a, EI = p.elasticity * 1e9 * p.inertia * 1e-8;
  const ra = type === 'point' ? P * b / L : P * L / 2;
  const rb = type === 'point' ? P * a / L : ra;
  const samples = Array.from({ length: 201 }, (_, i) => {
    const x = i * L / 200;
    const shear = type === 'point' ? (x < a ? ra : -rb) : ra - P * x;
    const moment = type === 'point' ? ra * x - P * Math.max(0, x - a) : ra * x - P * x * x / 2;
    const deflection = type === 'distributed'
      ? P * 1000 * x * (L ** 3 - 2 * L * x ** 2 + x ** 3) / (24 * EI) * 1000
      : x <= a ? P * 1000 * b * x * (L * L - b * b - x * x) / (6 * L * EI) * 1000
        : P * 1000 * a * (L - x) * (L * L - a * a - (L - x) ** 2) / (6 * L * EI) * 1000;
    return { x, shear, moment, deflection };
  });
  return { ra, rb, moment: type === 'point' ? ra * a : P * L * L / 8, shear: Math.max(ra, rb), deflection: Math.max(...samples.map(s => s.deflection)), samples };
}
function Field({ label, unit, value, onChange, hint }: { label: string; unit: string; value: number; onChange: (n: number) => void; hint?: string }) {
  return <label className="block min-w-0 text-sm font-medium text-slate-700">{label}
    <span className="mt-2 flex min-h-11 overflow-hidden rounded-lg border border-[#dfe5e7] bg-white focus-within:ring-2 focus-within:ring-teal-600">
      <input type="number" step="any" min="0" value={value} onChange={e => onChange(Number(e.target.value))} className="w-full min-w-0 px-3 py-2.5 text-[15px] text-slate-800 outline-none" />
      <span className="flex min-w-14 items-center justify-center border-l border-[#e8ecee] bg-[#f8fafb] px-3 text-sm font-normal text-slate-600">{unit}</span>
    </span>{hint && <span className="mt-1.5 block text-xs font-normal text-slate-500">{hint}</span>}
  </label>;
}
function Beam({ p, type, ra, rb }: { p: Parameters; type: LoadType; ra: number; rb: number }) {
  const x = 75 + p.position / p.length * 610;
  return <svg viewBox="0 0 760 250" className="w-full" role="img" aria-label={`Viga de ${p.length} metros, carga ${p.load} ${type === 'point' ? 'quilonewtons' : 'quilonewtons por metro'}. Reações A ${fmt(ra)} e B ${fmt(rb)} quilonewtons.`}>
    <defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v7" stroke="#b0bfc3" strokeWidth="2" /></pattern><marker id="down" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="m0 0 6 3-6 3" fill="#0b9288" /></marker></defs>
    {type === 'point' ? <><path d={`M${x} 44V108`} stroke="#0b9288" strokeWidth="2.5" markerEnd="url(#down)" /><text x={x} y="30" textAnchor="middle" fill="#0c8179" fontSize="15" fontWeight="600">P = {fmt(p.load, 0)} kN</text></> : <><path d="M75 48h610" stroke="#0b9288" strokeWidth="2" />{Array.from({ length: 19 }, (_, i) => <path key={i} d={`M${75 + i * 610 / 18} 48v60`} stroke="#0b9288" strokeWidth="1.6" markerEnd="url(#down)" />)}<text x="380" y="30" textAnchor="middle" fill="#0c8179" fontSize="15">q = {fmt(p.load, 0)} kN/m</text></>}
    <rect x="69" y="118" width="622" height="10" rx="2" fill="#526b77" />
    <path d="m75 130-13 23h26Zm610 0-13 20h26Z" fill="#e8eef0" stroke="#647b85" strokeWidth="1.5" />
    <circle cx="678" cy="155" r="3" fill="none" stroke="#647b85" /><circle cx="692" cy="155" r="3" fill="none" stroke="#647b85" />
    <path d="M53 160h44m566 3h44" stroke="#81949c" /><rect x="53" y="161" width="44" height="7" fill="url(#hatch)" /><rect x="663" y="164" width="44" height="7" fill="url(#hatch)" />
    <text x="38" y="147" fill="#405965" fontSize="14" fontWeight="600">A</text><text x="712" y="147" fill="#405965" fontSize="14" fontWeight="600">B</text>
    <text x="75" y="192" textAnchor="middle" fill="#526873" fontSize="13">Rₐ = {fmt(ra)} kN</text><text x="685" y="192" textAnchor="middle" fill="#526873" fontSize="13">Rᵦ = {fmt(rb)} kN</text>
    <path d="M75 211v18m610-18v18M75 220h610" stroke="#afbdc3" /><path d="m81 216-6 4 6 4m598-8 6 4-6 4" fill="none" stroke="#afbdc3" />
    <rect x="332" y="208" width="96" height="24" fill="#fbfcfd" /><text x="380" y="225" textAnchor="middle" fill="#526873" fontSize="13">L = {fmt(p.length)} m</text>
  </svg>;
}
function Diagram({ result, metric, length }: { result: ReturnType<typeof calculate>; metric: 'shear' | 'moment' | 'deflection'; length: number }) {
  const max = Math.max(...result.samples.map(s => Math.abs(s[metric])), 0.001);
  const baseline = metric === 'shear' ? 95 : 38;
  const points = result.samples.map(s => `${55 + s.x / length * 645},${baseline + (metric === 'shear' ? -1 : 1) * s[metric] / max * 75}`).join(' ');
  return <svg viewBox="0 0 760 180" className="w-full" role="img" aria-label={`Diagrama de ${metric === 'shear' ? 'esforço cortante' : metric === 'moment' ? 'momento fletor' : 'flecha'}, valor máximo ${fmt(max)}`}>
    {[55, 216.25, 377.5, 538.75, 700].map((x, i) => <g key={x}><path d={`M${x} 16v125`} stroke="#e7edef" strokeDasharray="4 4" /><text x={x} y="164" textAnchor="middle" fontSize="12" fill="#647580">{fmt(length * i / 4, 1)} m</text></g>)}
    <path d={`M55 ${baseline}H700`} stroke="#bdcbd0" />
    <polygon points={`55,${baseline} ${points} 700,${baseline}`} fill="#0c988b" fillOpacity=".10" />
    <polyline points={points} fill="none" stroke="#089588" strokeWidth="2.5" strokeLinejoin="round" />
    <text x="55" y={metric === 'shear' ? 14 : 132} fontSize="12" fill="#087c72" fontWeight="600">{fmt(max)} {metric === 'shear' ? 'kN' : metric === 'moment' ? 'kN·m' : 'mm'}</text>
  </svg>;
}
type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};
function InstallApp() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [instructions, setInstructions] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const display = window.matchMedia('(display-mode: standalone)');
    const updateInstalled = () => setInstalled(display.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    const receivePrompt = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt); };
    const onInstalled = () => { setInstalled(true); setPrompt(null); };
    const onNetwork = () => setOnline(navigator.onLine);
    updateInstalled();
    display.addEventListener('change', updateInstalled);
    window.addEventListener('beforeinstallprompt', receivePrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onNetwork);
    window.addEventListener('offline', onNetwork);
    let active = true;
    // Production-only: never cache Vite development modules or the preview shell.
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
        .then(() => navigator.serviceWorker.ready)
        .then(() => { if (active) setOfflineReady(true); })
        .catch(() => { if (active) setNotice('Não foi possível preparar o modo offline. Tente recarregar com internet.'); });
    }
    return () => {
      active = false;
      display.removeEventListener('change', updateInstalled);
      window.removeEventListener('beforeinstallprompt', receivePrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onNetwork);
      window.removeEventListener('offline', onNetwork);
    };
  }, []);
  async function install() {
    if (!prompt) { setInstructions(v => !v); return; }
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      setPrompt(null);
      setNotice(choice.outcome === 'accepted' ? 'Instalação solicitada. Confirme a conclusão no navegador.' : 'Instalação cancelada. Você pode tentar novamente pelo menu do navegador.');
    } catch { setPrompt(null); setInstructions(true); }
  }
  return <section aria-label="Aplicativo Alpha byte" className="mb-6 rounded-xl border border-teal-200 bg-teal-50 p-4 md:p-5">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white bg-[rgb(0,_0,_0)]"><Icon name="beam" className="h-6 w-6" /></span>
        <div><h2 className="text-base font-semibold text-teal-950">{installed ? 'Alpha byte no seu dispositivo' : 'Sua calculadora, agora em aplicativo'}</h2>
          <p role="status" className="mt-1 text-sm text-teal-800">{!online ? 'Você está offline.' : installed ? 'Aplicativo instalado.' : 'Instale no celular ou computador, sem loja de aplicativos.'}{offlineReady ? ' Pronto para calcular offline.' : ' O modo offline fica disponível na versão publicada, após carregar com internet.'}</p>
        </div>
      </div>
      {!installed && <button onClick={install} aria-expanded={instructions} aria-controls="install-instructions" className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-900 focus-visible:ring-offset-2"><Icon name="download" className="h-4 w-4" />{prompt ? 'Instalar aplicativo' : instructions ? 'Ocultar instruções' : 'Como instalar'}</button>}
    </div>
    {instructions && !installed && <div id="install-instructions" className="mt-4 space-y-2 border-t border-teal-200 pt-4 text-sm leading-6 text-teal-950">
      <p><strong>Android ou computador:</strong> abra o link publicado no Chrome ou Edge. No menu ⋮, escolha “Instalar aplicativo” ou “Adicionar à tela inicial”.</p>
      <p><strong>iPhone ou iPad:</strong> abra o link no Safari, toque em Compartilhar → “Adicionar à Tela de Início” e confirme em “Adicionar”.</p>
      <p>Abra o site fora do painel de prévia, em HTTPS. A opção depende do navegador e pode não aparecer se o app já estiver instalado. Carregue uma vez com internet e aguarde a indicação “Pronto para calcular offline”.</p>
    </div>}
    {notice && <p role="status" className="mt-3 text-sm text-teal-950">{notice}</p>}
  </section>;
}
function loadLast(): { p: Parameters; type: LoadType } {
  try {
    const saved = JSON.parse(localStorage.getItem('alphabyte-last') || 'null');
    if (saved && (saved.type === 'point' || saved.type === 'distributed')
      && Object.keys(initial).every(key => typeof saved.p?.[key] === 'number' && Number.isFinite(saved.p[key]) && saved.p[key] > 0)
      && (saved.type !== 'point' || saved.p.position < saved.p.length)) return saved;
  } catch { /* Storage may be blocked or contain invalid data. */ }
  return { p: initial, type: 'point' };
}
export default function App() {
  const [snapshot, setSnapshot] = useState(loadLast);
  const [form, setForm] = useState(snapshot.p);
  const [type, setType] = useState<LoadType>(snapshot.type);
  const [tab, setTab] = useState<'shear' | 'moment' | 'deflection'>('moment');
  const [page, setPage] = useState('calculator');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const result = calculate(snapshot.p, snapshot.type);
  const dirty = JSON.stringify(form) !== JSON.stringify(snapshot.p) || type !== snapshot.type;
  const change = (key: keyof Parameters) => (n: number) => setForm(p => ({ ...p, [key]: n }));
  function submit() {
    if (Object.values(form).some(n => !Number.isFinite(n) || n <= 0) || (type === 'point' && form.position >= form.length)) {
      setError('Informe valores positivos. A posição da carga deve estar dentro do vão.'); return;
    }
    setError(''); setSnapshot({ p: { ...form }, type }); setMessage('Cálculo atualizado com sucesso.');
    try { localStorage.setItem('alphabyte-last', JSON.stringify({ p: form, type })); } catch { /* Preview works without local storage. */ }
  }
  function download() {
    const text = `ALPHA BYTE — Relatório de cálculo\nViga biapoiada | ${snapshot.type === 'point' ? 'Carga pontual' : 'Carga distribuída'}\nVão: ${snapshot.p.length} m\nCarga: ${snapshot.p.load} ${snapshot.type === 'point' ? 'kN' : 'kN/m'}\nPosição: ${snapshot.p.position} m\nE: ${snapshot.p.elasticity} GPa | I: ${snapshot.p.inertia} cm⁴\nRA: ${fmt(result.ra)} kN\nRB: ${fmt(result.rb)} kN\nMomento máximo: ${fmt(result.moment)} kN.m\nCortante máximo: ${fmt(result.shear)} kN\nFlecha máxima: ${fmt(result.deflection)} mm\n\nModelo elástico linear de Euler–Bernoulli. Sem peso próprio automático. Uso educacional; exige validação profissional.`;
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'alpha-byte-calculo.txt'; a.click(); URL.revokeObjectURL(url);
  }
  return <div className="min-h-screen overflow-x-hidden bg-[#f5f7f9] font-sans text-[#243642] selection:bg-teal-100">
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-[224px] flex-col border-r border-[#e4e9ed] bg-white lg:flex">
      <a href="#" onClick={() => setPage('calculator')} className="flex h-[90px] items-center gap-3 px-7"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0a8d81] text-white"><Icon name="beam" className="h-6 w-6" /></span><span className="text-[22px] font-bold tracking-[-1px]">alpha<span className="font-normal">byte</span><span className="text-teal-600">.</span></span></a>
      <div className="px-7 pb-4 pt-7 text-xs font-semibold tracking-[.14em] text-slate-500">ÁREA DE TRABALHO</div>
      <nav className="space-y-2 px-4" aria-label="Navegação principal">{[{ id: 'calculator', icon: 'grid' as const, label: 'Calculadora' }, { id: 'guide', icon: 'book' as const, label: 'Guia de utilização' }].map(item => <button key={item.id} onClick={() => setPage(item.id)} className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-4 text-sm font-medium transition focus-visible:ring-2 focus-visible:ring-teal-600 ${page === item.id ? 'bg-[#e9f5f2] text-[#087d71]' : 'text-slate-600 hover:bg-slate-50'}`}><Icon name={item.icon} />{item.label}{page === item.id && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-teal-600" />}</button>)}</nav>
      <div className="mx-5 mt-auto mb-6 rounded-xl border border-[#e4ebe9] bg-[#f7faf9] p-4"><span className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-white text-teal-700"><Icon name="layers" /></span><p className="text-sm font-semibold">Engenharia mais simples.</p><p className="mt-2 text-sm leading-relaxed text-slate-600">Menos contas manuais.<br />Mais tempo para projetar.</p><div className="mt-5 border-t border-[#e1e9e6] pt-3 text-xs text-slate-500">Alpha byte · versão 1.0</div></div>
    </aside>
    <div className="lg:ml-[224px]">
      <header className="flex min-h-[76px] items-center justify-between gap-4 border-b border-[#e4e9ed] bg-white px-5 md:px-9"><div className="flex items-center gap-3 text-sm"><span className="font-bold lg:hidden">alpha byte.</span><span className="hidden text-slate-500 sm:inline">Ferramentas</span><Icon name="chevron" className="hidden h-3.5 w-3.5 text-slate-500 sm:block" /><span className="font-medium">{page === 'calculator' ? 'Viga biapoiada' : 'Guia de utilização'}</span></div><div className="flex items-center gap-4"><span className="hidden items-center gap-2 rounded-full border border-[#dcebe5] bg-[#f7fbf9] px-3 py-1.5 text-xs font-medium text-[#39745f] sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-[#299d71]" />Análise estrutural</span><button onClick={() => setPage(page === 'guide' ? 'calculator' : 'guide')} aria-label="Abrir guia de utilização" className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-teal-600"><Icon name="info" /></button></div></header>
      <main className="mx-auto max-w-[1480px] px-5 py-8 md:px-9">
        <InstallApp />
        <div className="mb-7 flex flex-wrap items-start justify-between gap-4"><div><div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.15em] text-teal-700"><span className="h-1 w-5 bg-teal-600" />Calculadora estrutural</div><h1 className="text-[30px] font-semibold tracking-[-1px] md:text-[34px]">{page === 'calculator' ? 'Viga biapoiada' : 'Entenda o seu cálculo'}</h1><p className="mt-2 text-sm leading-relaxed text-slate-500">Calcule reações de apoio, esforços e deformações de forma simples e precisa.</p></div><button onClick={download} className="mt-2 flex min-h-11 items-center gap-2 rounded-lg border border-[#dce3e7] bg-white px-4 text-sm font-medium shadow-xs hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-teal-600"><Icon name="download" className="h-4 w-4" />Exportar relatório</button></div>
        {page === 'guide' ? <section className="max-w-3xl rounded-xl border border-[#e0e7eb] bg-white p-8"><h2 className="text-xl font-semibold">Do modelo aos resultados</h2><div className="mt-6 space-y-6">{[['01', 'Defina a geometria', 'Informe o vão em metros, o módulo de elasticidade em GPa e o momento de inércia em cm⁴.'], ['02', 'Escolha o carregamento', 'Use uma carga pontual em uma posição interna ao vão ou uma carga uniforme em toda a extensão. Os valores são positivos e atuam para baixo.'], ['03', 'Calcule e explore', 'Clique em Calcular viga. Alterne entre os diagramas e exporte os resultados em texto. O último cálculo é salvo apenas neste navegador.'], ['04', 'Conheça as hipóteses', 'Apoios ideais, pequenas deformações, rigidez constante e comportamento elástico linear de Euler–Bernoulli. O peso próprio não é incluído automaticamente. A flecha máxima é estimada em 201 posições. Não substitui a verificação de um engenheiro.']].map(([n, title, description]) => <div key={n} className="flex gap-4"><span className="font-mono text-teal-700">{n}</span><div><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-7 text-slate-600">{description}</p></div></div>)}</div><button onClick={() => setPage('calculator')} className="mt-8 min-h-11 rounded-lg bg-teal-700 px-5 text-sm font-medium text-white">Voltar à calculadora</button></section> :
        <div className="grid items-start gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
          <section className="overflow-hidden rounded-xl border border-[#e0e6ea] bg-white shadow-xs">
            <div className="flex items-center gap-3 border-b border-[#e8ecef] px-6 py-5"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#edf6f4] text-teal-700"><Icon name="beam" className="h-4 w-4" /></span><h2 className="text-base font-semibold">Parâmetros da viga</h2></div>
            <div className="space-y-6 p-6"><div><h3 className="mb-4 text-xs font-semibold uppercase tracking-[.09em] text-slate-500">01 · Geometria</h3><Field label="Comprimento do vão (L)" unit="m" value={form.length} onChange={change('length')} /></div>
              <div className="border-t border-[#edf0f2] pt-5"><h3 className="mb-4 text-xs font-semibold uppercase tracking-[.09em] text-slate-500">02 · Carregamento</h3><div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-[#f1f4f6] p-1">{(['point', 'distributed'] as const).map(t => <button key={t} aria-pressed={type === t} onClick={() => setType(t)} className={`min-h-11 rounded-md text-sm font-medium focus-visible:ring-2 focus-visible:ring-teal-600 ${type === t ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600'}`}>{t === 'point' ? '↓  Pontual' : '↓↓↓  Distribuída'}</button>)}</div><div className="space-y-4"><Field label={type === 'point' ? 'Intensidade da carga (P)' : 'Carga distribuída (q)'} unit={type === 'point' ? 'kN' : 'kN/m'} value={form.load} onChange={change('load')} />{type === 'point' && <Field label="Posição da carga (a)" unit="m" value={form.position} onChange={change('position')} hint="Distância a partir do apoio esquerdo (A)" />}</div></div>
              <div className="border-t border-[#edf0f2] pt-5"><h3 className="mb-4 text-xs font-semibold uppercase tracking-[.09em] text-slate-500">03 · Propriedades da seção</h3><div className="space-y-4"><Field label="Módulo de elasticidade (E)" unit="GPa" value={form.elasticity} onChange={change('elasticity')} /><Field label="Momento de inércia (I)" unit="cm⁴" value={form.inertia} onChange={change('inertia')} /></div></div>
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <div className="space-y-2"><button onClick={submit} className="flex min-h-12 w-full items-center justify-center gap-3 rounded-lg text-sm font-semibold text-white shadow-sm transition hover:bg-[#08796e] focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 bg-[var(--color-teal-700)]">Calcular viga<Icon name="arrow" className="h-4 w-4" /></button><button onClick={() => { setForm(initial); setType('point'); setSnapshot({ p: initial, type: 'point' }); setError(''); setMessage('Parâmetros restaurados.'); }} className="flex min-h-11 w-full items-center justify-center gap-2 text-sm text-slate-500 hover:text-slate-800 focus-visible:ring-2 focus-visible:ring-teal-600"><Icon name="reset" className="h-3.5 w-3.5" />Restaurar parâmetros</button></div>
            </div>
          </section>
          <div className="min-w-0 space-y-5">
            <section className="overflow-hidden rounded-xl border border-[#e0e6ea] bg-white shadow-xs"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8ecef] px-6 py-5"><h2 className="text-base font-semibold">Modelo estrutural</h2><span className="rounded-md bg-[#f2f5f7] px-2.5 py-1 text-xs text-slate-600">Viga biapoiada · {snapshot.type === 'point' ? 'Carga pontual' : 'Carga distribuída'}</span></div><div className="bg-[#fbfcfd] px-3 pt-5 md:px-7"><Beam p={snapshot.p} type={snapshot.type} ra={result.ra} rb={result.rb} /></div><div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#edf0f2] px-6 py-3 text-xs text-slate-500"><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-teal-600" />Representação esquemática</span><span>Dimensões em metros · sem escala</span></div></section>
            <div className="flex items-center justify-between gap-3 pt-1"><h2 className="text-base font-semibold">Resultados da análise</h2><span className={`flex items-center gap-1.5 text-xs ${dirty ? 'text-amber-700' : 'text-teal-700'}`}><Icon name={dirty ? 'info' : 'check'} className="h-3.5 w-3.5" />{dirty ? 'Recalcule para atualizar' : 'Cálculo atualizado'}</span></div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-2 min-[1450px]:grid-cols-4">{[{ label: 'Reação no apoio A', value: result.ra, unit: 'kN', symbol: 'Rₐ' }, { label: 'Reação no apoio B', value: result.rb, unit: 'kN', symbol: 'Rᵦ' }, { label: 'Momento máximo', value: result.moment, unit: 'kN·m', symbol: 'M' }, { label: 'Flecha máxima', value: result.deflection, unit: 'mm', symbol: 'δ' }].map((item, i) => <div key={item.label} className={`min-w-0 rounded-xl border p-4 ${i === 2 ? 'border-[#b9ded6] bg-[#edf7f3]' : 'border-[#e0e6ea] bg-white'}`}><div className="mb-3 flex items-center justify-between gap-1"><span className="text-xs text-slate-600">{item.label}</span><span className={`text-sm font-medium ${i === 2 ? 'text-teal-700' : 'text-slate-500'}`}>{item.symbol}</span></div><div className={`text-[26px] font-semibold tracking-tight ${i === 2 ? 'text-[#087d70]' : 'text-[#2c414d]'}`}>{fmt(item.value)} <span className="text-xs font-normal tracking-normal text-slate-500">{item.unit}</span></div></div>)}</div>
            <section className="overflow-hidden rounded-xl border border-[#e0e6ea] bg-white shadow-xs"><div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5"><h2 className="text-base font-semibold">Diagramas de esforços</h2><span className="flex items-center gap-2 text-xs text-slate-500"><span className="h-0.5 w-4 bg-teal-600" />{tab === 'moment' ? 'Momento fletor' : tab === 'shear' ? 'Esforço cortante' : 'Linha elástica'}</span></div><div role="tablist" aria-label="Diagramas" className="mx-6 mt-4 flex gap-5 border-b border-[#e8edef]">{([{ id: 'moment', label: 'Momento fletor' }, { id: 'shear', label: 'Cortante' }, { id: 'deflection', label: 'Flecha' }] as const).map(t => <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`min-h-11 border-b-2 text-sm font-medium focus-visible:ring-2 focus-visible:ring-teal-600 ${tab === t.id ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500'}`}>{t.label}</button>)}</div><div className="px-4 pt-5 pb-2"><Diagram result={result} metric={tab} length={snapshot.p.length} /></div></section>
            <div className="flex gap-2.5 rounded-lg border border-[#e0e8ec] bg-[#edf2f5] p-3.5 text-xs leading-5 text-slate-600"><Icon name="info" className="mt-0.5 h-4 w-4" /><p>Modelo elástico linear, com rigidez constante e apoios ideais. Resultados para estudo e pré-dimensionamento; a verificação por um profissional habilitado é indispensável.</p></div>
          </div>
        </div>}
        <footer className="mt-8 flex flex-wrap justify-between gap-3 border-t border-[#e1e7eb] pt-5 text-xs text-slate-500"><span>© {new Date().getFullYear()} Alpha byte. Feito para simplificar a engenharia.</span><span>Cálculos no navegador · Unidades do Sistema Internacional</span></footer>
        <span role="status" className="sr-only">{message}</span>
      </main>
    </div>
  </div>;
}
